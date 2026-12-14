import { describe, it, expect, afterEach, vi } from "vitest";
import { act, render } from "@testing-library/react";
import { createEngine, type FormEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { useStepUrl, type StepUrlOptions } from "../../src";

// useStepUrl keeps the current step in the URL. The URL is a request, the
// engine's guard (goToStep) decides: a link to a step the respondent has not
// legitimately reached is refused and the URL is put back. Moving pushes a
// history entry, so the browser's Back and Forward walk the path.

type Mode = "stepped" | "conversational" | "classic";
const text = (id: string, extra: object = {}) => ({ id, type: "short_text", label: id, ...extra });

function form(displayMode: Mode): FormEngineSchema {
  return {
    id: `url-${displayMode}`,
    version: "1.0.0",
    title: "URL",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections: [
      {
        id: "plan",
        title: "Plan",
        questions: [text("name", { required: true }), text("tier")],
        onExit: {
          rules: [{ condition: { field: "tier", operator: "eq", value: "ent" }, jumpTo: "ent" }],
        },
      },
      { id: "gen", title: "General", questions: [text("g1")], onExit: { rules: [], default: "end" } },
      { id: "ent", title: "Enterprise", questions: [text("e1")] },
      { id: "end", title: "End", questions: [text("done")] },
    ],
  } as unknown as FormEngineSchema;
}

const engineFor = (mode: Mode) => createEngine(form(mode), { telemetry: false });
const step = () => new URLSearchParams(window.location.search).get("step");
const at = (engine: FormEngine) => engine.getState().currentSectionId;

function Sync({ engine, options }: { engine: FormEngine; options?: StepUrlOptions }) {
  useStepUrl(engine, options);
  return null;
}

/** A browser Back or Forward: change the URL, then tell the page. */
function browserNavigatesTo(search: string) {
  act(() => {
    window.history.replaceState(null, "", `/${search}`);
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
}

afterEach(() => {
  window.history.replaceState(null, "", "/");
});

describe("writing the step", () => {
  it("puts the current step in the URL on mount, without adding history", () => {
    const length = window.history.length;
    render(<Sync engine={engineFor("stepped")} />);

    expect(step()).toBe("plan");
    expect(window.history.length).toBe(length);
  });

  it("pushes a history entry as the respondent moves", () => {
    const engine = engineFor("stepped");
    render(<Sync engine={engine} />);
    const length = window.history.length;

    act(() => {
      engine.setValue("name", "Ada");
      engine.nextSection();
    });

    expect(step()).toBe("gen");
    expect(window.history.length).toBe(length + 1);
  });

  it("does not push for changes that stay on the same step", () => {
    const engine = engineFor("stepped");
    render(<Sync engine={engine} />);
    const length = window.history.length;

    act(() => engine.setValue("name", "Ada"));

    expect(window.history.length).toBe(length);
  });

  it("keeps the page's other query parameters", () => {
    window.history.replaceState(null, "", "/?utm=mail");
    render(<Sync engine={engineFor("stepped")} />);

    expect(window.location.search).toBe("?utm=mail&step=plan");
  });

  it("uses question ids in conversational mode", () => {
    render(<Sync engine={engineFor("conversational")} />);

    expect(step()).toBe("name");
  });
});

describe("reading the step: the guard decides", () => {
  it("opens a step named in the URL when it is on the respondent's path", () => {
    const engine = engineFor("stepped");
    engine.setValue("name", "Ada");
    engine.setValue("tier", "ent");
    engine.nextSection();
    engine.nextSection();
    engine.prevSection();
    engine.prevSection();
    window.history.replaceState(null, "", "/?step=end");

    render(<Sync engine={engine} />);

    expect(at(engine)).toBe("end");
    expect(step()).toBe("end");
  });

  it("refuses a step not reached, and puts the URL back", () => {
    const engine = engineFor("stepped");
    window.history.replaceState(null, "", "/?step=end");

    render(<Sync engine={engine} />);

    expect(at(engine)).toBe("plan");
    expect(step()).toBe("plan");
  });

  it("treats an unknown id like any refused step", () => {
    window.history.replaceState(null, "", "/?step=%3Cscript%3E");
    const engine = engineFor("stepped");

    render(<Sync engine={engine} />);

    expect(step()).toBe("plan");
  });
});

describe("the browser's Back and Forward", () => {
  function walked() {
    const engine = engineFor("stepped");
    render(<Sync engine={engine} />);
    act(() => {
      engine.setValue("name", "Ada");
      engine.setValue("tier", "ent");
      engine.nextSection();
      engine.nextSection();
    });
    return engine;
  }

  it("Back moves the engine back along the path", () => {
    const engine = walked();

    browserNavigatesTo("?step=ent");

    expect(at(engine)).toBe("ent");
  });

  it("moving because of Back does not push a new entry", () => {
    const engine = walked();
    const length = window.history.length;

    browserNavigatesTo("?step=plan");

    expect(at(engine)).toBe("plan");
    expect(window.history.length).toBe(length);
  });

  it("a history entry the respondent can no longer reach is put back", () => {
    const engine = walked();
    browserNavigatesTo("?step=plan");
    act(() => engine.setValue("tier", "basic"));

    browserNavigatesTo("?step=end");

    expect(at(engine)).toBe("plan");
    expect(step()).toBe("plan");
  });
});

describe("options and lifecycle", () => {
  it("uses the parameter name it is given", () => {
    render(<Sync engine={engineFor("stepped")} options={{ param: "at" }} />);

    expect(new URLSearchParams(window.location.search).get("at")).toBe("plan");
  });

  it("works with any router through read and write", () => {
    let url: string | null = "end";
    const write = vi.fn((id: string) => {
      url = id;
    });
    const engine = engineFor("stepped");

    render(<Sync engine={engine} options={{ read: () => url, write }} />);

    expect(write).toHaveBeenCalledWith("plan", { replace: true });
    expect(url).toBe("plan");
  });

  it("does nothing in classic mode, which has no steps", () => {
    render(<Sync engine={engineFor("classic")} />);

    expect(window.location.search).toBe("");
  });

  it("stops listening when unmounted", () => {
    const engine = engineFor("stepped");
    const view = render(<Sync engine={engine} />);
    act(() => {
      engine.setValue("name", "Ada");
      engine.nextSection();
    });
    view.unmount();

    browserNavigatesTo("?step=plan");

    expect(at(engine)).toBe("gen");
  });
});
