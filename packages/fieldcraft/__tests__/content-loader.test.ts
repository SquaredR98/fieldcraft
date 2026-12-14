import { describe, it, expect, vi, afterEach } from "vitest";
import type { FormEngineSchema } from "../src";
import { createFlowEngine, FlowInputError } from "../src/engine/create-flow-engine";
import { compile, type ContentPack } from "../src/flow";

// With `loadContent`, the lean engine fetches text itself: the current step
// and the steps it can lead to, in one request, never twice. Failures retry
// with backoff, then show as an error the renderer can offer to retry.

function schemaIn(displayMode: string): FormEngineSchema {
  return {
    id: "load",
    version: "1.0.0",
    title: "Form title",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections: [
      {
        id: "s1",
        title: "About you",
        questions: [
          { id: "name", type: "short_text", label: "Your name" },
          { id: "tier", type: "short_text", label: "Tier" },
        ],
      },
      {
        id: "s2",
        title: "Wrap up",
        questions: [{ id: "done", type: "short_text", label: "Done?" }],
      },
    ],
  } as unknown as FormEngineSchema;
}

const telemetry = false;
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup(displayMode = "conversational") {
  const { flow, content } = compile(schemaIn(displayMode));
  /** Only the requested ids, plus the root: what a per-step endpoint returns. */
  const pick = (ids: string[], skip: string[] = []): ContentPack => {
    const keep = ids.filter((id) => !skip.includes(id));
    const from = (all: Record<string, unknown>) =>
      Object.fromEntries(keep.filter((id) => id in all).map((id) => [id, all[id]]));
    return {
      ...content,
      sections: from(content.sections),
      items: from(content.items),
    } as ContentPack;
  };
  return { flow, content, pick };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("what is requested", () => {
  it("asks for the current step and the next one in one request (conversational)", async () => {
    const { flow, pick } = setup();
    const loadContent = vi.fn(async (ids: string[]) => pick(ids));

    createFlowEngine({ flow }, { telemetry, loadContent });
    await flush();

    expect(loadContent).toHaveBeenCalledTimes(1);
    expect(loadContent).toHaveBeenCalledWith(["s1", "name", "tier"]);
  });

  it("asks for whole sections in stepped mode", async () => {
    const { flow, pick } = setup("stepped");
    const loadContent = vi.fn(async (ids: string[]) => pick(ids));

    createFlowEngine({ flow }, { telemetry, loadContent });
    await flush();

    expect(loadContent).toHaveBeenCalledWith(["s1", "name", "tier", "s2", "done"]);
  });

  it("asks for everything at once in classic mode, which has no steps", async () => {
    const { flow, pick } = setup("classic");
    const loadContent = vi.fn(async (ids: string[]) => pick(ids));

    const engine = createFlowEngine({ flow }, { telemetry, loadContent });
    await flush();

    expect(loadContent).toHaveBeenCalledWith(["s1", "name", "tier", "s2", "done"]);
    expect(engine.getNextCandidates()).toEqual([]);
  });

  it("asks only for the current step when prefetch is off", async () => {
    const { flow, pick } = setup();
    const loadContent = vi.fn(async (ids: string[]) => pick(ids));

    createFlowEngine({ flow }, { telemetry, loadContent, prefetch: false });
    await flush();

    expect(loadContent).toHaveBeenCalledWith(["s1", "name"]);
  });

  it("moving on asks only for what is not loaded yet", async () => {
    const { flow, pick } = setup();
    const loadContent = vi.fn(async (ids: string[]) => pick(ids));
    const engine = createFlowEngine({ flow }, { telemetry, loadContent });
    await flush();

    engine.nextQuestion();
    await flush();

    expect(engine.getState().currentQuestionId).toBe("tier");
    expect(loadContent).toHaveBeenLastCalledWith(["s2", "done"]);
    expect(engine.getQuestionById("done")?.label).toBe("Done?");
  });

  it("never asks twice for ids already on their way", async () => {
    const { flow, pick } = setup();
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const loadContent = vi.fn(async (ids: string[]) => {
      await gate;
      return pick(ids);
    });
    const engine = createFlowEngine({ flow }, { telemetry, loadContent });

    engine.setValue("name", "A");
    engine.setValue("name", "Ad");
    engine.setValue("name", "Ada");
    release();
    await flush();

    expect(loadContent).toHaveBeenCalledTimes(1);
  });
});

describe("status", () => {
  it("is loading until the current step's text arrives, then ready", async () => {
    const { flow, pick } = setup();
    const engine = createFlowEngine({ flow }, { telemetry, loadContent: async (ids) => pick(ids) });

    expect(engine.getContentState().status).toBe("loading");
    await flush();
    expect(engine.getContentState().status).toBe("ready");
    expect(engine.getQuestionById("name")?.label).toBe("Your name");
  });

  it("notifies on changes of status only, with a stable snapshot between them", async () => {
    const { flow, pick } = setup();
    const engine = createFlowEngine({ flow }, { telemetry, loadContent: async (ids) => pick(ids) });
    const listener = vi.fn();
    engine.onContentStateChange(listener);
    await flush();
    const snapshot = engine.getContentState();

    engine.setValue("name", "Ada");

    expect(listener).toHaveBeenCalledTimes(1);
    expect(engine.getContentState()).toBe(snapshot);
  });

  it("without a loader, reflects content given by hand", () => {
    const { flow, content } = setup();
    const engine = createFlowEngine({ flow }, { telemetry });

    expect(engine.getContentState().status).toBe("loading");
    engine.addContent(content);
    expect(engine.getContentState().status).toBe("ready");
  });
});

describe("failures", () => {
  it("retries with backoff, then reports the error", async () => {
    vi.useFakeTimers();
    const { flow } = setup();
    const loadContent = vi.fn(async () => {
      throw new Error("offline");
    });
    const engine = createFlowEngine({ flow }, { telemetry, loadContent });

    await vi.advanceTimersByTimeAsync(0);
    expect(loadContent).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(500);
    expect(loadContent).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1000);
    expect(loadContent).toHaveBeenCalledTimes(3);

    expect(engine.getContentState().status).toBe("error");
    expect(String(engine.getContentState().error)).toMatch(/offline/);
  });

  it("retryContent tries again, and recovers", async () => {
    const { flow, pick } = setup();
    let down = true;
    const loadContent = vi.fn(async (ids: string[]) => {
      if (down) {
        throw new Error("offline");
      }
      return pick(ids);
    });
    const engine = createFlowEngine({ flow }, { telemetry, loadContent, retry: { attempts: 0 } });
    await flush();
    expect(engine.getContentState().status).toBe("error");

    down = false;
    engine.retryContent();
    await flush();

    expect(engine.getContentState().status).toBe("ready");
  });

  it("re-requests only the ids a response left out", async () => {
    const { flow, pick } = setup();
    const loadContent = vi.fn(async (ids: string[]) => pick(ids, ["tier"]));
    const engine = createFlowEngine({ flow }, { telemetry, loadContent, retry: { delayMs: 0 } });
    await flush();
    await flush();

    expect(loadContent).toHaveBeenNthCalledWith(2, ["tier"]);
    // A failed prefetch does not make the current step an error.
    expect(engine.getContentState().status).toBe("ready");
  });

  it("a step whose prefetch failed gets one fresh attempt when reached", async () => {
    const { flow, pick } = setup();
    let skip = ["tier"];
    const loadContent = vi.fn(async (ids: string[]) => pick(ids, skip));
    const engine = createFlowEngine({ flow }, { telemetry, loadContent, retry: { attempts: 0 } });
    await flush();

    skip = [];
    engine.nextQuestion();
    await flush();

    expect(engine.getState().currentQuestionId).toBe("tier");
    expect(engine.getContentState().status).toBe("ready");
    expect(engine.getQuestionById("tier")?.label).toBe("Tier");
  });

  it("treats content for another version as a failure", async () => {
    const { flow, pick } = setup();
    const loadContent = async (ids: string[]) => ({ ...pick(ids), sv: "9.9.9" });
    const engine = createFlowEngine({ flow }, { telemetry, loadContent, retry: { attempts: 0 } });
    await flush();

    expect(engine.getContentState().status).toBe("error");
    expect(engine.getContentState().error).toBeInstanceOf(FlowInputError);
    expect(engine.getQuestionById("name")?.label).toBe("");
  });
});
