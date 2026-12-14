import { drizzle } from "drizzle-orm/postgres-js";
import pg from "postgres";
import type { SubmitAdapter, FormResponse } from "../../index";
import { createId } from "@paralleldrive/cuid2";
import type { PostgresAdapterConfig } from "./types";
import { storedAnswers } from "../encryption";
import { responsesTable } from "./schema";

/** Create a Postgres submit adapter using Drizzle ORM. */
export function createPostgresAdapter(config: PostgresAdapterConfig): SubmitAdapter {
  const client = pg(config.connectionString, {
    ssl: config.ssl ?? process.env.NODE_ENV === "production",
  });
  const db = drizzle(client);
  const responses = responsesTable(config.table);
  const toStored = storedAnswers(config);

  return {
    name: "postgres",

    async submit(response: FormResponse): Promise<void> {
      const stored = toStored(response.values);
      // `data` is a text column: the answers as JSON, or one encrypted string.
      const data = typeof stored === "string" ? stored : JSON.stringify(stored);

      await db.insert(responses).values({
        // The response's id as the key: a submission sent again is stored once.
        id: response.responseId ?? createId(),
        schemaId: response.schemaId,
        schemaVersion: response.schemaVersion,
        sessionToken: response.sessionToken,
        data,
        metadata: response.metadata,
        completionTimeMs: response.completionTimeMs,
      }).onConflictDoNothing();

      config.onSuccess?.(response);
    },

    onError: config.onError,
  };
}
