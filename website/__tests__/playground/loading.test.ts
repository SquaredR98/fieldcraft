import { describe, it, expect, vi } from "vitest";
import type { FormEngineSchema } from "@squaredr/fieldcraft";
import { createLoadRun } from "@/utils/playground/loading";

// The Lab runs a lean engine next to the form, over a simulated network, to
// show what the lean path fetches and when. Latency is injected so these
// checks never wait on a real clock.

const schema = {
  id: "lab-load",
  version: "1.0.0",
  title: "Lab load",
  submitAction: { type: "callback" },
  settings: { displayMode: "conversational" },
  sections: [
    {
      id: "s1",
      title: "One",
      questions: [
        { id: "a", type: "short_text", label: "A" },
        { id: "b", type: "short_text", label: "B" },
      ],
    },
    { id: "s2", title: "Two", questions: [{ id: "c", type: "short_text", label: "C" }] },
    { id: "s3", title: "Three", questions: [{ id: "d", type: "short_text", label: "D" }] },
  ],
} as unknown as FormEngineSchema;

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const instant = () => Promise.resolve();

describe("requests", () => {
  it("logs the first request with its ids, then its size once it lands", async () => {
    let t = 0;
    const run = createLoadRun(schema, { network: "fast", wait: instant, now: () => t });

    expect(run.requests()).toEqual([
      expect.objectContaining({ n: 1, ids: ["s1", "a", "b"], startedAt: 0, outcome: "pending" }),
    ]);
    t = 150;
    await flush();

    const [first] = run.requests();
    expect(first.outcome).toBe("ok");
    expect(first.endedAt).toBe(150);
    expect(first.bytes).toBeGreaterThan(0);
  });

  it("waits the network's latency before answering", async () => {
    const wait = vi.fn(instant);
    createLoadRun(schema, { network: "slow", wait });
    await flush();

    expect(wait).toHaveBeenCalledWith(800);
  });

  it("offline, every attempt fails and the step shows an error until retried", async () => {
    const run = createLoadRun(schema, { network: "offline", wait: instant, retryDelayMs: 0 });
    await flush();
    await flush();
    await flush();

    expect(run.requests().map((r) => r.outcome)).toEqual(["failed", "failed", "failed"]);
    expect(run.engine.getContentState().status).toBe("error");
  });
});

describe("content map", () => {
  it("marks the current step, the next one, and what has not been fetched", async () => {
    const run = createLoadRun(schema, { network: "instant", wait: instant });
    await flush();

    const [one, two, three] = run.contentMap();
    expect(one).toMatchObject({ id: "s1", state: "loaded", current: true });
    expect(one.items.map((i) => [i.id, i.state, i.current, i.candidate])).toEqual([
      ["a", "loaded", true, false],
      ["b", "loaded", false, true],
    ]);
    expect(two).toMatchObject({ id: "s2", state: "none" });
    expect(three.items[0]).toMatchObject({ id: "d", state: "none", candidate: false });
  });

  it("shows ids on their way as loading", () => {
    const run = createLoadRun(schema, { network: "fast", wait: () => new Promise(() => {}) });

    expect(run.contentMap()[0].items[0].state).toBe("loading");
  });

  it("follows the engine as it moves", async () => {
    const run = createLoadRun(schema, { network: "instant", wait: instant });
    await flush();

    run.engine.nextQuestion();
    await flush();

    const [, two] = run.contentMap();
    expect(two).toMatchObject({ id: "s2", state: "loaded", candidate: true });
    expect(run.requests().at(-1)?.ids).toEqual(["s2", "c"]);
  });
});

describe("totals and lifecycle", () => {
  it("counts how much of the content has been downloaded", async () => {
    const run = createLoadRun(schema, { network: "instant", wait: instant });
    await flush();

    const totals = run.totals();
    expect(totals.loadedIds).toBe(3);
    expect(totals.totalIds).toBe(7);
    expect(totals.loadedBytes).toBeGreaterThan(0);
    expect(totals.loadedBytes).toBeLessThan(totals.totalBytes);
  });

  it("notifies on every change, and stops after dispose", async () => {
    const run = createLoadRun(schema, { network: "instant", wait: instant });
    const listener = vi.fn();
    run.subscribe(listener);
    await flush();
    const calls = listener.mock.calls.length;
    expect(calls).toBeGreaterThan(0);

    run.dispose();
    run.engine.nextQuestion();
    await flush();

    expect(listener).toHaveBeenCalledTimes(calls);
  });
});
