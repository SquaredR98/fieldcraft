import { randomBytes } from "node:crypto";
import { describe, it, expect, vi, beforeEach } from "vitest";

// Encryption in the Postgres and Supabase adapters, against stand-in databases.
// Found 2026-12-14: Postgres ignored `encryptFields`, and both stored plain
// text when the key was missing (an unset environment variable), silently.

const rows: Record<string, unknown>[] = [];

vi.mock("postgres", () => ({ default: () => ({}) }));
vi.mock("drizzle-orm/postgres-js", () => ({
  drizzle: () => ({
    insert: () => ({
      values: (row: Record<string, unknown>) => {
        rows.push(row);
        const done = Promise.resolve();
        return Object.assign(done, { onConflictDoNothing: () => done });
      },
    }),
  }),
}));

const { createPostgresAdapter } = await import("../../src/adapters/postgres/postgres-adapter");
const { createSupabaseAdapter } = await import("../../src/adapters/supabase/supabase-adapter");
const { encrypt, decrypt, decryptFields } = await import("../../src/adapters/encryption");

const KEY = randomBytes(32).toString("base64");
const values = { name: "Ada", ssn: "123-45-6789", dob: "1815-12-10" };
const response = {
  schemaId: "s1",
  schemaVersion: "1",
  sessionToken: "t1",
  values,
  metadata: {},
  completionTimeMs: 10,
  submittedAt: "2026-01-01T00:00:00Z",
};

const supabaseClient = {
  from: () => ({
    upsert: async (row: Record<string, unknown>) => {
      rows.push(row);
      return { error: null };
    },
  }),
};

type Config = { encryptFields?: string[]; encryptionKey?: string };

/** Each adapter, reduced to: create with this config, submit, return what it stored. */
const adapters = {
  postgres: {
    create: (config: Config) => createPostgresAdapter({ connectionString: "postgres://x", ...config }),
    // Postgres stores `data` as text.
    stored: () => {
      const data = rows.at(-1)?.data as string;
      return data.startsWith("{") ? (JSON.parse(data) as unknown) : data;
    },
  },
  supabase: {
    create: (config: Config) =>
      createSupabaseAdapter({ client: supabaseClient as never, ...config }),
    stored: () => rows.at(-1)?.data,
  },
};

beforeEach(() => {
  rows.length = 0;
});

describe.each(Object.entries(adapters))("%s adapter", (_, adapter) => {
  it("encrypts only the listed fields, leaving the rest readable", async () => {
    const created = adapter.create({ encryptFields: ["ssn", "dob"], encryptionKey: KEY });
    await created.submit(response as never);
    const stored = adapter.stored() as Record<string, string>;
    expect(stored.name).toBe("Ada");
    expect(stored.ssn).not.toContain("123");
    expect(stored.dob).not.toContain("1815");
    expect(decryptFields(stored, ["ssn", "dob"], KEY)).toEqual(values);
  });

  it("encrypts the whole answers object when given a key alone", async () => {
    await adapter.create({ encryptionKey: KEY }).submit(response as never);
    const stored = adapter.stored();
    expect(typeof stored).toBe("string");
    expect(JSON.parse(decrypt(stored as string, KEY))).toEqual(values);
  });

  it("stores the answers as they are when no encryption is configured", async () => {
    await adapter.create({}).submit(response as never);
    expect(adapter.stored()).toEqual(values);
  });

  it("refuses encryptFields without a key, instead of storing them in plain text", () => {
    expect(() => adapter.create({ encryptFields: ["ssn"] })).toThrow(/encryptionKey/);
  });

  it("refuses an encryptionKey that is passed but empty (an unset variable)", () => {
    expect(() => adapter.create({ encryptionKey: undefined })).toThrow(/encryptionKey/);
    expect(() => adapter.create({ encryptFields: ["ssn"], encryptionKey: "" })).toThrow(/encryptionKey/);
  });

  it("refuses a key that is not 32 bytes when created, not on the first submit", () => {
    expect(() => adapter.create({ encryptionKey: randomBytes(16).toString("base64") })).toThrow(
      /32 bytes/,
    );
  });
});

describe("decrypt", () => {
  it("round-trips", () => {
    expect(decrypt(encrypt("secret", KEY), KEY)).toBe("secret");
  });

  it("rejects a value that was cut short", () => {
    const whole = Buffer.from(encrypt("secret", KEY), "base64");
    const cut = whole.subarray(0, whole.length - 12).toString("base64");
    expect(() => decrypt(cut, KEY)).toThrow();
  });

  it("rejects a value too short to hold an IV and a tag", () => {
    expect(() => decrypt(Buffer.alloc(20).toString("base64"), KEY)).toThrow(/too short/);
  });
});
