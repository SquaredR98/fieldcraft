import type { SubmitAdapter, FormResponse } from "../../index";
import type { SupabaseAdapterConfig } from "./types";
import { storedAnswers } from "../encryption";

/** Create a Supabase submit adapter. */
export function createSupabaseAdapter(config: SupabaseAdapterConfig): SubmitAdapter {
  const toStored = storedAnswers(config);
  return {
    name: "supabase",

    async submit(response: FormResponse): Promise<void> {
      const values = toStored(response.values);

      const { error } = await config.client.from(config.table ?? "formengine_responses").insert({
        schema_id: response.schemaId,
        schema_version: response.schemaVersion,
        session_token: response.sessionToken,
        data: values,
        metadata: response.metadata,
        completion_time_ms: response.completionTimeMs,
        submitted_at: response.submittedAt,
      });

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
