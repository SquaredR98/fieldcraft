import { pgTable, text, timestamp, json, integer, index, uniqueIndex } from "drizzle-orm/pg-core";

const RESPONSES = "formengine_responses";
const DRAFTS = "formengine_drafts";

/** Index names: the original ones for the default table, prefixed for any other. */
const indexName = (table: string, fallback: string, suffix: string) =>
  table === RESPONSES || table === DRAFTS ? fallback : `${table}_${suffix}`;

/** The responses table, under any name (`config.table`). */
export function responsesTable(name: string = RESPONSES) {
  return pgTable(
    name,
    {
      id: text("id").primaryKey(),
      schemaId: text("schema_id").notNull(),
      schemaVersion: text("schema_version").notNull(),
      sessionToken: text("session_token").notNull(),
      data: text("data").notNull(),
      metadata: json("metadata"),
      completionTimeMs: integer("completion_time_ms"),
      submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
    },
    (table) => ({
      schemaIdx: index(indexName(name, "fe_responses_schema_idx", "schema_idx")).on(table.schemaId),
      sessionIdx: index(indexName(name, "fe_responses_session_idx", "session_idx")).on(
        table.sessionToken,
      ),
    }),
  );
}

/** The drafts table, under any name (`config.table`). */
export function draftsTable(name: string = DRAFTS) {
  return pgTable(
    name,
    {
      id: text("id").primaryKey(),
      schemaId: text("schema_id").notNull(),
      sessionToken: text("session_token").notNull(),
      partialData: json("partial_data").notNull(),
      currentSectionId: text("current_section_id"),
      visitedSectionIds: json("visited_section_ids").$type<string[]>(),
      // 2.0: the respondent's path, so a resumed draft continues on it. Nullable:
      // rows saved before 2.0 have none.
      footprint: json("footprint").$type<string[]>(),
      footprintIndex: integer("footprint_index"),
      expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
      createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
      updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    },
    (table) => ({
      sessionUniqueIdx: uniqueIndex(
        indexName(name, "fe_drafts_session_unique_idx", "session_unique_idx"),
      ).on(table.schemaId, table.sessionToken),
      expiresIdx: index(indexName(name, "fe_drafts_expires_idx", "expires_idx")).on(
        table.expiresAt,
      ),
    }),
  );
}

/** Responses table for the Postgres adapter (default name). */
export const responses = responsesTable();

/** Drafts table for the Postgres adapter (default name). */
export const drafts = draftsTable();
