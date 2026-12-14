import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createEngine } from "../src/engine/create-engine";
import type { FormEngineSchema } from "../src/types/schema";

// Drafts resume on reload (owner, 2026-12-13, after acceptance agent T2):
// each page load used to make a new random session id, so a saved draft was
// never found again, and nothing saved at all without autoSaveIntervalMs.
// Now, in a browser with drafts allowed: one id per form is kept, the draft
// saves a second after the last change, a found draft blocks saving until it
// is resumed or discarded, and a successful submit forgets the id.

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.useFakeTimers();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, String(v)),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
      key: (i: number) => [...store.keys()][i] ?? null,
      get length() {
        return store.size;
      },
    },
  });
});
afterEach(() => {
  vi.useRealTimers();
  delete (globalThis as { localStorage?: Storage }).localStorage;
});

const schema = (settings: Record<string, unknown> = {}) =>
  ({
    id: "intake",
    version: "1.0.0",
    title: "Intake",
    submitAction: { type: "callback" },
    settings: { displayMode: "stepped", ...settings },
    sections: [
      { id: "a", title: "A", questions: [{ id: "name", type: "short_text", label: "Name" }] },
      { id: "b", title: "B", questions: [{ id: "city", type: "short_text", label: "City" }] },
    ],
  }) as unknown as FormEngineSchema;

const open = (s = schema(), options = {}) =>
  createEngine(s, { telemetry: false, onSubmit: async () => {}, ...options });

describe("a draft survives a reload", () => {
  it("saves a second after the last change, and the next page load finds it", async () => {
    const first = open();
    first.setValue("name", "Ada");
    await vi.advanceTimersByTimeAsync(1100);
    first.destroy();

    const second = open();
    expect(second.getState().hasDraft).toBe(true);
    expect(await second.loadDraft()).toBe(true);
    expect(second.getState().values.name).toBe("Ada");
  });

  it("a found draft is not overwritten before it is resumed or discarded", async () => {
    const first = open();
    first.setValue("name", "Ada");
    await vi.advanceTimersByTimeAsync(1100);
    first.destroy();

    const second = open(schema(), { autoSaveIntervalMs: 200 });
    second.setValue("city", "Pune");
    await vi.advanceTimersByTimeAsync(1500);
    expect(await second.loadDraft()).toBe(true);
    expect(second.getState().values.name).toBe("Ada");
  });

  it("after Start over, the new answers save again", async () => {
    const first = open();
    first.setValue("name", "Ada");
    await vi.advanceTimersByTimeAsync(1100);
    first.destroy();

    const second = open();
    second.clearDraft();
    second.setValue("name", "Grace");
    await vi.advanceTimersByTimeAsync(1100);
    second.destroy();

    const third = open();
    await third.loadDraft();
    expect(third.getState().values.name).toBe("Grace");
  });

  it("a successful submit forgets the id: the next visit starts fresh", async () => {
    const first = open();
    first.setValue("name", "Ada");
    await vi.advanceTimersByTimeAsync(1100);
    expect((await first.submit()).success).toBe(true);
    first.destroy();

    expect(open().getState().hasDraft).toBe(false);
  });

  it("allowDraftSave: false saves nothing", async () => {
    const first = open(schema({ allowDraftSave: false }));
    first.setValue("name", "Ada");
    await vi.advanceTimersByTimeAsync(1100);
    expect(store.size).toBe(0);
  });

  it("a sessionToken you pass is used as is", async () => {
    const first = open(schema(), { sessionToken: "mine" });
    first.setValue("name", "Ada");
    await vi.advanceTimersByTimeAsync(1100);
    expect([...store.keys()].some((k) => k.includes("mine"))).toBe(true);
    expect([...store.keys()].some((k) => k.startsWith("fc_session__"))).toBe(false);
  });
});
