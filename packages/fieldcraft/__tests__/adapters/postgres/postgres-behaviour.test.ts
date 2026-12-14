import { describe, it, expect, vi, beforeEach } from "vitest";
import { getTableName } from "drizzle-orm";

// The Postgres adapters against a stand-in database: what they write, and to
// which table. Found 2026-12-13: `table` was declared, documented and ignored
// (1.x too), so `table: "form_drafts"` silently wrote to formengine_drafts.

const calls: { op: string; table: string; row?: Record<string, unknown> }[] = [];
let stored: Record<string, unknown> | undefined;

const chain = (result: unknown) => {
  const self: Record<string, unknown> = {};
  for (const m of ["from", "where", "limit", "set"]) {
    self[m] = () => self;
  }
  (self as { then: unknown }).then = (resolve: (v: unknown) => void) => resolve(result);
  return self;
};

vi.mock("postgres", () => ({ default: () => ({}) }));
vi.mock("drizzle-orm/postgres-js", () => ({
  drizzle: () => ({
    insert: (table: Parameters<typeof getTableName>[0]) => ({
      values: (row: Record<string, unknown>) => {
        calls.push({ op: "insert", table: getTableName(table), row });
        const done = Promise.resolve();
        return Object.assign(done, { onConflictDoNothing: () => done });
      },
    }),
    update: (table: Parameters<typeof getTableName>[0]) => ({
      set: (row: Record<string, unknown>) => {
        calls.push({ op: "update", table: getTableName(table), row });
        return chain(undefined);
      },
    }),
    select: () => ({
      from: (table: Parameters<typeof getTableName>[0]) => {
        calls.push({ op: "select", table: getTableName(table) });
        return chain(stored ? [stored] : []);
      },
    }),
    delete: (table: Parameters<typeof getTableName>[0]) => {
      calls.push({ op: "delete", table: getTableName(table) });
      return chain(undefined);
    },
  }),
}));

const { createPostgresAdapter } = await import("../../../src/adapters/postgres/postgres-adapter");
const { createPostgresDraftAdapter } =
  await import("../../../src/adapters/postgres/postgres-draft-adapter");

const draft = {
  schemaId: "s1",
  sessionToken: "t1",
  partialData: { name: "Ada" },
  footprint: ["intro", "q1", "q3"],
  footprintIndex: 2,
  savedAt: "2026-01-01T00:00:00Z",
  expiresAt: "2026-01-04T00:00:00Z",
};

beforeEach(() => {
  calls.length = 0;
  stored = undefined;
});

describe("the Postgres adapters", () => {
  it("write to the table you name, or the default", async () => {
    const response = { schemaId: "s1", sessionToken: "t1", values: {}, metadata: {} } as never;
    await createPostgresAdapter({ connectionString: "x", table: "my_responses" }).submit(response);
    await createPostgresAdapter({ connectionString: "x" }).submit(response);
    await createPostgresDraftAdapter({ connectionString: "x", table: "form_drafts" }).save(draft);
    expect(calls.filter((c) => c.op === "insert").map((c) => c.table)).toEqual([
      "my_responses",
      "formengine_responses",
      "form_drafts",
    ]);
  });

  it("a draft keeps its path, on insert and on update", async () => {
    const adapter = createPostgresDraftAdapter({ connectionString: "x" });
    await adapter.save(draft);
    expect(calls.find((c) => c.op === "insert")?.row).toMatchObject({
      footprint: ["intro", "q1", "q3"],
      footprintIndex: 2,
    });
    stored = { id: "d1" };
    await adapter.save({ ...draft, footprintIndex: 1 });
    expect(calls.find((c) => c.op === "update")?.row).toMatchObject({
      footprint: ["intro", "q1", "q3"],
      footprintIndex: 1,
    });
  });

  it("loads the path back; a row saved before 2.0 loads without it", async () => {
    const adapter = createPostgresDraftAdapter({ connectionString: "x" });
    const row = {
      schemaId: "s1",
      sessionToken: "t1",
      partialData: {},
      currentSectionId: null,
      visitedSectionIds: null,
      updatedAt: new Date("2026-01-01T00:00:00Z"),
      expiresAt: new Date("2026-01-04T00:00:00Z"),
    };
    stored = { ...row, footprint: ["q1", "q2"], footprintIndex: 1 };
    expect(await adapter.load("s1", "t1")).toMatchObject({
      footprint: ["q1", "q2"],
      footprintIndex: 1,
    });
    stored = { ...row, footprint: null, footprintIndex: null };
    const old = await adapter.load("s1", "t1");
    expect(old?.footprint).toBeUndefined();
    expect(old?.footprintIndex).toBeUndefined();
  });
});
