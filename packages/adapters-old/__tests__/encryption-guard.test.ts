import { randomBytes } from "node:crypto";
import { describe, it, expect, vi, beforeEach } from "vitest";

// 1.x security fix (2026-12-14): an adapter configured to encrypt never
// stores plain text. It refuses the configuration instead; what it stores is
// unchanged, so code reading existing rows keeps working.

const rows: Record<string, unknown>[] = [];

vi.mock("postgres", () => ({ default: () => ({}) }));
vi.mock("drizzle-orm/postgres-js", () => ({
  drizzle: () => ({
    insert: () => ({
      values: async (row: Record<string, unknown>) => {
        rows.push(row);
      },
    }),
  }),
}));

const { createPostgresAdapter } = await import("../src/postgres/postgres-adapter");
const { createSupabaseAdapter } = await import("../src/supabase/supabase-adapter");
const { encrypt, decrypt } = await import("../src/postgres/encryption");
const { decryptFields } = await import("../src/supabase/encryption");

const KEY = randomBytes(32).toString("base64");
const values = { name: "Ada", ssn: "123-45-6789" };
const response = {
  schemaId: "s1",
  schemaVersion: "1",
  sessionToken: "t1",
  values,
  metadata: {},
  completionTimeMs: 10,
  submittedAt: "2026-01-01T00:00:00Z",
};
const client = {
  from: () => ({
    insert: async (row: Record<string, unknown>) => {
      rows.push(row);
      return { error: null };
    },
  }),
};

type Config = { encryptFields?: string[]; encryptionKey?: string };
const postgres = (config: Config) =>
  createPostgresAdapter({ connectionString: "postgres://x", ...config });
const supabase = (config: Config) => createSupabaseAdapter({ client: client as never, ...config });

beforeEach(() => {
  rows.length = 0;
});

describe.each([
  ["postgres", postgres],
  ["supabase", supabase],
] as const)("%s adapter refuses to store plain text it was asked to encrypt", (_, create) => {
  it("encryptFields without a key", () => {
    expect(() => create({ encryptFields: ["ssn"] })).toThrow(/encryptionKey/);
  });

  it("an encryptionKey passed but empty (an unset variable)", () => {
    expect(() => create({ encryptionKey: undefined })).toThrow(/encryptionKey/);
    expect(() => create({ encryptFields: ["ssn"], encryptionKey: "" })).toThrow(/encryptionKey/);
  });

  it("a key that is not 32 bytes, when created", () => {
    expect(() =>
      create({ encryptFields: ["ssn"], encryptionKey: randomBytes(16).toString("base64") }),
    ).toThrow(/32 bytes/);
  });
});

describe("what 1.x stores is unchanged", () => {
  it("Postgres: the whole answers object, encrypted, with a key", async () => {
    await postgres({ encryptionKey: KEY }).submit(response as never);
    expect(JSON.parse(decrypt(rows[0]?.data as string, KEY))).toEqual(values);
  });

  it("Supabase: the listed fields, encrypted", async () => {
    await supabase({ encryptFields: ["ssn"], encryptionKey: KEY }).submit(response as never);
    const data = rows[0]?.data as Record<string, unknown>;
    expect(data.name).toBe("Ada");
    expect(decryptFields(data, ["ssn"], KEY)).toEqual(values);
  });

  it("Supabase refuses a key without encryptFields, which would encrypt nothing", () => {
    expect(() => supabase({ encryptionKey: KEY })).toThrow(/encryptFields/);
  });

  it("no encryption configured: the answers as they are", async () => {
    await supabase({}).submit(response as never);
    expect(rows[0]?.data).toEqual(values);
  });
});

describe("decrypt", () => {
  it("rejects a value too short to hold an IV and a tag", () => {
    expect(() => decrypt(Buffer.alloc(20).toString("base64"), KEY)).toThrow(/too short/);
  });

  it("still round-trips", () => {
    expect(decrypt(encrypt("secret", KEY), KEY)).toBe("secret");
  });
});
