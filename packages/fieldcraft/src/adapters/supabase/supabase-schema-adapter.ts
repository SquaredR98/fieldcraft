import type {
  SchemaAdapter,
  SchemaListParams,
  SchemaListResult,
  FormEngineSchema,
} from "../../index";
import type { SupabaseSchemaAdapterConfig } from "./types";

/**
 * Create a Supabase schema adapter for persisting FormEngineSchema documents.
 *
 * Requires a `formengine_schemas` table (or custom name) with the following columns:
 *
 * ```sql
 * create table formengine_schemas (
 *   id text primary key,
 *   title text not null default '',
 *   version text not null default '1.0.0',
 *   status text not null default 'draft',
 *   definition jsonb not null,
 *   created_at timestamptz not null default now(),
 *   updated_at timestamptz not null default now()
 * );
 * ```
 */
type Row = Record<string, unknown>;
type Client = SupabaseSchemaAdapterConfig["client"];

const SORT_COLUMNS: Record<string, string> = {
  title: "title",
  updatedAt: "updated_at",
  createdAt: "created_at",
};

function fail(config: SupabaseSchemaAdapterConfig, what: string, message: string): never {
  const err = new Error(`Supabase schema ${what} failed: ${message}`);
  config.onError?.(err);
  throw err;
}

/** The list query: search, status, sort and the page's range. */
function listQuery(client: Client, table: string, params: SchemaListParams = {}) {
  const {
    page = 1,
    pageSize = 20,
    search,
    status,
    sortBy = "updatedAt",
    sortOrder = "desc",
  } = params;
  const from = (page - 1) * pageSize;
  let query = client.from(table).select("id, title, version, status, created_at, updated_at");
  if (search) {
    query = query.ilike("title", `%${search}%`);
  }
  if (status) {
    query = query.eq("status", status);
  }
  const column = SORT_COLUMNS[sortBy] ?? "updated_at";
  const range = query
    .order(column, { ascending: sortOrder === "asc" })
    .range(from, from + pageSize - 1);
  return { query: range, page, pageSize, from };
}

function toItem(row: Row): SchemaListResult["items"][number] {
  return {
    id: row.id as string,
    title: row.title as string,
    version: row.version as string,
    updatedAt: row.updated_at as string,
    createdAt: row.created_at as string,
    status: row.status as "draft" | "published" | "archived" | undefined,
  };
}

async function listSchemas(
  client: Client,
  table: string,
  params: SchemaListParams | undefined,
): Promise<SchemaListResult> {
  const { query, page, pageSize, from } = listQuery(client, table, params);
  const { data, error } = (await query.then(
    (res: { data: unknown; error: Error | null }) => res,
  )) as unknown as { data: Row[] | null; error: Error | null };
  if (error || !data) {
    return { items: [], total: 0, page, pageSize };
  }
  const items = data.map(toItem);
  // No count query: a full page means there may be more, so the total runs one past it.
  const total = items.length < pageSize ? from + items.length : from + pageSize + 1;
  return { items, total, page, pageSize };
}

export function createSupabaseSchemaAdapter(config: SupabaseSchemaAdapterConfig): SchemaAdapter {
  const tableName = config.table ?? "formengine_schemas";

  return {
    name: "supabase-schema",

    async save(schema: FormEngineSchema): Promise<void> {
      const { error } = await config.client.from(tableName).upsert(
        {
          id: schema.id,
          title: schema.title ?? "",
          version: schema.version ?? "1.0.0",
          status: "draft",
          definition: schema,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" },
      );

      if (error) {
        fail(config, "save", error.message);
      }
    },

    async load(schemaId: string): Promise<FormEngineSchema | null> {
      const { data, error } = await config.client
        .from(tableName)
        .select("definition")
        .eq("id", schemaId)
        .single();

      if (error || !data) {
        return null;
      }

      return data.definition as FormEngineSchema;
    },

    async delete(schemaId: string): Promise<void> {
      const { error } = (await config.client.from(tableName).delete().eq("id", schemaId)) as {
        error: Error | null;
      };

      if (error) {
        fail(config, "delete", error.message);
      }
    },

    list: (params?: SchemaListParams) => listSchemas(config.client, tableName, params),

    onError: config.onError,
  };
}
