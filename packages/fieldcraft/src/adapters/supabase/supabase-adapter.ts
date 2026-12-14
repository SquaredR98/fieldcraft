import type { SubmitAdapter, FormResponse } from "../../index";
import type { SupabaseAdapterConfig } from "./types";
import { storedAnswers } from "../encryption";
import { generateSessionToken } from "../../utils/session-token";

/** Create a Supabase submit adapter. */
export function createSupabaseAdapter(config: SupabaseAdapterConfig): SubmitAdapter {
  const toStored = storedAnswers(config);
  return {
    name: "supabase",

    async submit(response: FormResponse): Promise<void> {
      const values = toStored(response.values);

      // Keyed by the response's id (a unique column): sent again, stored once.
      const { error } = await config.client.from(config.table ?? "formengine_responses").upsert(
        {
          response_id: response.responseId ?? generateSessionToken(),
          schema_id: response.schemaId,
          schema_version: response.schemaVersion,
          session_token: response.sessionToken,
          data: values,
          metadata: response.metadata,
          completion_time_ms: response.completionTimeMs,
          submitted_at: response.submittedAt,
        },
        { onConflict: "response_id", ignoreDuplicates: true },
      );

      if (error) {
        const err = new Error(`Supabase insert failed: ${error.message}`);
        config.onError?.(err);
        throw err;
      }

      config.onSuccess?.(response, values);
    },

    onError: config.onError,
  };
}
