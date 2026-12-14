import { describe, it, expect, vi, beforeEach } from "vitest";
import { createEngine, createHttpAdapter, type FormEngineSchema, type FormResponse } from "../src";
import { createWebhookAdapter } from "../src/adapters/webhook/webhook-adapter";

// A submission retried, by an adapter or by the respondent pressing Submit
// again after a failure, must not be stored twice. Found 2026-12-14: no
// response carried an id, the webhook retried 4xx answers, and Postgres gave
// every insert a fresh id.

const inserts: { row: Record<string, unknown>; ignoredConflict: boolean }[] = [];

vi.mock("postgres", () => ({ default: () => ({}) }));
vi.mock("drizzle-orm/postgres-js", () => ({
  drizzle: () => ({
    insert: () => ({
      values: (row: Record<string, unknown>) => {
        const entry = { row, ignoredConflict: false };
        inserts.push(entry);
        return {
          onConflictDoNothing: async () => {
            entry.ignoredConflict = true;
          },
          then: (resolve: (v: unknown) => void) => resolve(undefined),
        };
      },
    }),
  }),
}));

const { createPostgresAdapter } = await import("../src/adapters/postgres/postgres-adapter");
const { createSupabaseAdapter } = await import("../src/adapters/supabase/supabase-adapter");

const schema = {
  id: "contact",
  version: "1.0.0",
  title: "Contact",
  submitAction: { type: "callback" },
  sections: [
    { id: "s", title: "S", questions: [{ id: "name", type: "short_text", label: "Name" }] },
  ],
} as FormEngineSchema;

const response: FormResponse = {
  responseId: "9b2f6c1e-0d6a-4f3b-8a51-2c7e5d1f4a90",
  schemaId: "contact",
  schemaVersion: "1.0.0",
  submittedAt: "2026-01-01T00:00:00Z",
  sessionToken: "t1",
  values: { name: "Ada" },
};

const ok = () => ({ ok: true, status: 200, statusText: "OK", json: async () => ({}) });
const status = (code: number) => ({ ok: false, status: code, statusText: String(code) });

beforeEach(() => {
  vi.restoreAllMocks();
  inserts.length = 0;
});

describe("the engine gives each submission an id", () => {
  it("keeps the id when the respondent retries a failed submit with the same answers", async () => {
    const onSubmit = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(undefined);
    const engine = createEngine(schema, { onSubmit, telemetry: false });
    engine.setValue("name", "Ada");

    expect((await engine.submit()).success).toBe(false);
    expect((await engine.submit()).success).toBe(true);

    const [first, second] = onSubmit.mock.calls.map((c) => (c[0] as FormResponse).responseId);
    expect(first).toMatch(/^[0-9a-f-]{36}$/);
    expect(second).toBe(first);
  });

  it("uses a new id when an answer changed after the failure", async () => {
    const onSubmit = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(undefined);
    const engine = createEngine(schema, { onSubmit, telemetry: false });
    engine.setValue("name", "Ada");
    await engine.submit();
    engine.setValue("name", "Grace");
    await engine.submit();

    const [first, second] = onSubmit.mock.calls.map((c) => (c[0] as FormResponse).responseId);
    expect(second).not.toBe(first);
  });

  it("uses a new id after the form is reset", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const engine = createEngine(schema, { onSubmit, telemetry: false });
    engine.setValue("name", "Ada");
    await engine.submit();
    engine.resetForm();
    engine.setValue("name", "Ada");
    await engine.submit();

    const [first, second] = onSubmit.mock.calls.map((c) => (c[0] as FormResponse).responseId);
    expect(second).not.toBe(first);
  });
});

describe.each([
  [
    "webhook",
    () => createWebhookAdapter({ url: "https://x.test/hook", secret: "s", retryDelayMs: 1 }),
  ],
  ["http", () => createHttpAdapter({ url: "https://x.test/submit" })],
] as const)("the %s adapter", (_, make) => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    vi.spyOn(Math, "random").mockReturnValue(0);
  });

  const run = async (promise: Promise<void>) => {
    const settled = promise.then(
      () => "ok",
      (e: Error) => e,
    );
    await vi.runAllTimersAsync();
    return settled;
  };

  it("sends the response id as Idempotency-Key on every attempt", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(status(503)).mockResolvedValue(ok());
    vi.stubGlobal("fetch", fetch);
    expect(await run(make().submit(response))).toBe("ok");
    expect(fetch).toHaveBeenCalledTimes(2);
    for (const [, init] of fetch.mock.calls) {
      expect((init as RequestInit).headers).toMatchObject({
        "Idempotency-Key": response.responseId,
      });
    }
  });

  it("does not retry a 4xx answer: sending it again cannot succeed", async () => {
    const fetch = vi.fn().mockResolvedValue(status(400));
    vi.stubGlobal("fetch", fetch);
    expect(await run(make().submit(response))).toBeInstanceOf(Error);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("retries 429 (too many requests)", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(status(429)).mockResolvedValue(ok());
    vi.stubGlobal("fetch", fetch);
    expect(await run(make().submit(response))).toBe("ok");
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});

describe("the database adapters store a repeated submission once", () => {
  it("Postgres keys the row by the response id and ignores a duplicate", async () => {
    await createPostgresAdapter({ connectionString: "postgres://x" }).submit(response);
    expect(inserts[0]?.row.id).toBe(response.responseId);
    expect(inserts[0]?.ignoredConflict).toBe(true);
  });

  it("Supabase writes response_id and ignores a duplicate", async () => {
    const upsert = vi.fn().mockResolvedValue({ error: null });
    const client = { from: () => ({ upsert }) };
    await createSupabaseAdapter({ client: client as never }).submit(response);
    expect(upsert.mock.calls[0]?.[0]).toMatchObject({ response_id: response.responseId });
    expect(upsert.mock.calls[0]?.[1]).toEqual({
      onConflict: "response_id",
      ignoreDuplicates: true,
    });
  });
});
