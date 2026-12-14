import { describe, it, expect, vi } from "vitest";
import { createSupabaseSchemaAdapter } from "../../../src/adapters/supabase";
import type { FormEngineSchema } from "../../../src/index";

// The Supabase schema adapter against a stand-in client that records every
// call. Written 2026-12-13 to pin its behaviour before splitting it up (lint).

type Call = [string, ...unknown[]];

function client(result: { data?: unknown; error?: { message: string } | null } = {}) {
  const calls: Call[] = [];
  const response = { data: result.data ?? null, error: result.error ?? null };
  const chain: Record<string, unknown> = {};
  for (const method of ["select", "eq", "ilike", "order", "range", "upsert", "delete"]) {
    chain[method] = (...args: unknown[]) => {
      calls.push([method, ...args]);
      return chain;
    };
  }
  chain.single = async () => response;
  chain.then = (resolve: (value: unknown) => unknown) => Promise.resolve(response).then(resolve);
  const from = (table: string) => {
    calls.push(["from", table]);
    return chain;
  };
  return { calls, client: { from } as never };
}

const schema = { id: "s1", title: "Survey", version: "2.0.0" } as unknown as FormEngineSchema;

describe("createSupabaseSchemaAdapter", () => {
  it("save upserts the schema by id, into the table you name", async () => {
    const { calls, client: c } = client();
    await createSupabaseSchemaAdapter({ client: c, table: "forms" }).save(schema);
    expect(calls[0]).toEqual(["from", "forms"]);
    expect(calls[1][0]).toBe("upsert");
    expect(calls[1][1]).toMatchObject({
      id: "s1",
      title: "Survey",
      version: "2.0.0",
      status: "draft",
      definition: schema,
    });
    expect(calls[1][2]).toEqual({ onConflict: "id" });
  });

  it("save reports an error and throws", async () => {
    const onError = vi.fn();
    const { client: c } = client({ error: { message: "nope" } });
    await expect(createSupabaseSchemaAdapter({ client: c, onError }).save(schema)).rejects.toThrow(
      "Supabase schema save failed: nope",
    );
    expect(onError).toHaveBeenCalled();
  });

  it("load returns the definition, or null", async () => {
    const found = client({ data: { definition: schema } });
    expect(await createSupabaseSchemaAdapter({ client: found.client }).load("s1")).toBe(schema);
    expect(found.calls).toContainEqual(["eq", "id", "s1"]);
    const missing = client({ error: { message: "none" } });
    expect(await createSupabaseSchemaAdapter({ client: missing.client }).load("x")).toBeNull();
  });

  it("delete removes by id; an error throws", async () => {
    const ok = client();
    await createSupabaseSchemaAdapter({ client: ok.client }).delete("s1");
    expect(ok.calls).toContainEqual(["delete"]);
    expect(ok.calls).toContainEqual(["eq", "id", "s1"]);
    const bad = client({ error: { message: "locked" } });
    await expect(createSupabaseSchemaAdapter({ client: bad.client }).delete("s1")).rejects.toThrow(
      "Supabase schema delete failed: locked",
    );
  });

  it("list: defaults (page 1 of 20, newest first) and row mapping", async () => {
    const rows = [
      { id: "a", title: "A", version: "1", status: "draft", created_at: "c", updated_at: "u" },
    ];
    const { calls, client: c } = client({ data: rows });
    const result = await createSupabaseSchemaAdapter({ client: c }).list();
    expect(calls).toContainEqual(["order", "updated_at", { ascending: false }]);
    expect(calls).toContainEqual(["range", 0, 19]);
    expect(result).toEqual({
      items: [
        { id: "a", title: "A", version: "1", status: "draft", createdAt: "c", updatedAt: "u" },
      ],
      total: 1,
      page: 1,
      pageSize: 20,
    });
  });

  it("list: search, status, sort and paging", async () => {
    const rows = Array.from({ length: 5 }, (_, i) => ({ id: `r${i}` }));
    const { calls, client: c } = client({ data: rows });
    const result = await createSupabaseSchemaAdapter({ client: c }).list({
      search: "intake",
      status: "published",
      sortBy: "title",
      sortOrder: "asc",
      page: 3,
      pageSize: 5,
    });
    expect(calls).toContainEqual(["ilike", "title", "%intake%"]);
    expect(calls).toContainEqual(["eq", "status", "published"]);
    expect(calls).toContainEqual(["order", "title", { ascending: true }]);
    expect(calls).toContainEqual(["range", 10, 14]);
    // A full page means there may be more: the estimate runs one past it.
    expect(result.total).toBe(16);
  });

  it("list: unknown sort falls back to updated_at; an error gives an empty page", async () => {
    const { calls, client: c } = client({ error: { message: "down" } });
    const result = await createSupabaseSchemaAdapter({ client: c }).list({
      sortBy: "bogus" as never,
    });
    expect(calls).toContainEqual(["order", "updated_at", { ascending: false }]);
    expect(result).toEqual({ items: [], total: 0, page: 1, pageSize: 20 });
  });
});
