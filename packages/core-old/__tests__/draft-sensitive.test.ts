import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createEngine } from "../src/engine/create-engine";
import type { FormEngineSchema } from "../src/types/schema";
import type { DraftAdapter, DraftData } from "../src/types/adapters";

// Drafts (when on) save to the browser or a server. A password, a card,
// a signature, a photo or a file must never be part of one: on a shared
// machine the next person could read it.

const schema = {
  id: "sensitive",
  version: "1.0.0",
  title: "Sensitive",
  submitAction: { type: "callback" },
  sections: [
    {
      id: "s",
      title: "S",
      questions: [
        { id: "name", type: "short_text", label: "Name" },
        {
          id: "pw",
          type: "short_text",
          label: "Password",
          config: { type: "short_text", inputType: "password" },
        },
        { id: "card", type: "payment", label: "Card" },
        { id: "sig", type: "signature", label: "Signature" },
        { id: "photo", type: "image_capture", label: "Photo" },
        { id: "doc", type: "file_upload", label: "File" },
      ],
    },
  ],
} as unknown as FormEngineSchema;

const answers = {
  name: "Ada",
  pw: "hunter2",
  card: { number: "4242424242424242" },
  sig: "data:image/png;base64,AAAA",
  photo: "data:image/png;base64,BBBB",
  doc: [{ name: "id.pdf" }],
};

function fill(engine: ReturnType<typeof createEngine>) {
  for (const [id, value] of Object.entries(answers)) {
    engine.setValue(id, value);
  }
}

describe("a draft saved to a server", () => {
  it("keeps ordinary answers and leaves out sensitive ones", async () => {
    let saved: DraftData | undefined;
    const draftAdapter: DraftAdapter = {
      save: vi.fn(async (data: DraftData) => {
        saved = data;
      }),
      load: vi.fn(async () => null),
      delete: vi.fn(async () => {}),
    };
    const engine = createEngine(
      { ...schema, settings: { draftStorage: "server" } } as FormEngineSchema,
      { telemetry: false, draftAdapter },
    );
    fill(engine);
    await engine.saveDraft();

    expect(saved?.partialData).toEqual({ name: "Ada" });
  });
});

describe("a draft saved in the browser", () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      writable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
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
    // @ts-expect-error cleaning up the mock
    delete globalThis.localStorage;
  });

  it("never writes a password, card, signature, photo or file", async () => {
    const engine = createEngine(schema, { telemetry: false });
    fill(engine);
    await engine.saveDraft();

    const written = [...store.values()].join("");
    expect(written).toContain("Ada");
    for (const secret of ["hunter2", "4242424242424242", "AAAA", "BBBB", "id.pdf"]) {
      expect(written).not.toContain(secret);
    }
  });
});
