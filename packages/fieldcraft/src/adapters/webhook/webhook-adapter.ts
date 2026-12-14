import type { SubmitAdapter, FormResponse } from "../../index";
import type { WebhookAdapterConfig } from "./types";
import { signPayload, signedContent } from "./signer";
import { calculateDelay, sleep } from "./retry";
import { isRetryableStatus, redirectError } from "../retryable";

/** Create a webhook submit adapter with HMAC signing and retries. */
export function createWebhookAdapter(config: WebhookAdapterConfig): SubmitAdapter {
  if (!config.secret) {
    throw new Error("The webhook secret is empty: is its environment variable set?");
  }
  const maxRetries = config.retries ?? 3;
  const baseDelay = config.retryDelayMs ?? 1000;
  const backoff = config.retryBackoff ?? "exponential";
  const timeoutMs = config.timeoutMs ?? 30000;

  return {
    name: "webhook",

    async submit(response: FormResponse): Promise<void> {
      const payload = config.transform ? config.transform(response) : response;

      const body = JSON.stringify(payload);

      for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), timeoutMs);

          // Signed with the body, and fresh on each attempt, so a receiver
          // can refuse an old request (verifyWebhook does).
          const timestamp = new Date().toISOString();
          const signature = signPayload(signedContent(timestamp, body), config.secret);
          const res = await fetch(config.url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-FieldCraft-Signature": `sha256=${signature}`,
              "X-FieldCraft-Event": "submit",
              "X-FieldCraft-Timestamp": timestamp,
              ...(response.responseId ? { "Idempotency-Key": response.responseId } : {}),
              ...config.headers,
            },
            body,
            signal: controller.signal,
            redirect: "manual",
          });

          clearTimeout(timeout);

          const redirected = redirectError(res);
          if (redirected) {
            throw redirected;
          }

          if (res.ok) {
            config.onSuccess?.(response, res.status);
            return;
          }

          const failed = new Error(`Webhook returned ${res.status}: ${res.statusText}`);
          (failed as Error & { status?: number }).status = res.status;
          throw failed;
        } catch (error) {
          config.onError?.(error as Error, attempt);

          // A refused request (most 4xx) fails the same way every time.
          const status = (error as { status?: number }).status;
          if (attempt <= maxRetries && isRetryableStatus(status)) {
            const delay = calculateDelay(attempt, baseDelay, backoff);
            config.onRetry?.(attempt, delay);
            await sleep(delay);
          } else {
            throw error;
          }
        }
      }
    },

    onError: config.onError ? (err) => config.onError!(err, 0) : undefined,
  };
}
