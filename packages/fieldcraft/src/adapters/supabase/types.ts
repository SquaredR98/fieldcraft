import type { FormResponse } from "../../index";

export type SupabaseAdapterConfig = {
  /** Supabase client instance from @supabase/supabase-js */
  client: SupabaseClient;
  /** Table name for responses (default: "formengine_responses") */
  table?: string;
  /** Field ids to encrypt one by one; the rest stay readable. Needs `encryptionKey`. */
  encryptFields?: string[];
  /**
   * Base64-encoded 32-byte key. With `encryptFields`, those fields are
   * encrypted; alone, the whole answers object is. Passed but empty (an unset
   * environment variable), the adapter throws rather than store plain text.
   */
  encryptionKey?: string;
  /** Called after successful insert */
  onSuccess?: (response: FormResponse, record: unknown) => void;
  /** Called on error */
  onError?: (error: Error) => void;
};

export type SupabaseDraftAdapterConfig = {
  /** Supabase client instance */
  client: SupabaseClient;
  /** Table name for drafts (default: "formengine_drafts") */
  table?: string;
  /** Draft time-to-live in hours (default: 72) */
  ttlHours?: number;
};

/** Minimal Supabase client shape so we don't require the full dependency */
export type SupabaseClient = {
  from(table: string): SupabaseQueryBuilder;
};

type SupabaseQueryBuilder = {
  insert(values: Record<string, unknown>): SupabaseFilterBuilder;
  select(columns?: string): SupabaseFilterBuilder;
  upsert(
    values: Record<string, unknown>,
    options?: { onConflict?: string; ignoreDuplicates?: boolean },
  ): SupabaseFilterBuilder;
  delete(): SupabaseFilterBuilder;
};

export type SupabaseSchemaAdapterConfig = {
  /** Supabase client instance */
  client: SupabaseClient;
  /** Table name for schemas (default: "formengine_schemas") */
  table?: string;
  /** Called on error */
  onError?: (error: Error) => void;
};

type SupabaseFilterBuilder = {
  eq(column: string, value: unknown): SupabaseFilterBuilder;
  gt(column: string, value: unknown): SupabaseFilterBuilder;
  ilike(column: string, pattern: string): SupabaseFilterBuilder;
  order(column: string, options?: { ascending?: boolean }): SupabaseFilterBuilder;
  range(from: number, to: number): SupabaseFilterBuilder;
  single(): Promise<{ data: Record<string, unknown> | null; error: Error | null }>;
  then(resolve: (value: { data: unknown; error: Error | null }) => void): Promise<void>;
  // Make it work as a promise
  [Symbol.toStringTag]?: string;
};
