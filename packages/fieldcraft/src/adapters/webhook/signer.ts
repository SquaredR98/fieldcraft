import crypto from "node:crypto";

/** HMAC-SHA256 of a string, as hex. The webhook signs `${timestamp}.${body}`. */
export function signPayload(payload: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

/** What the webhook adapter signs: the timestamp it sends, a dot, the body. */
export function signedContent(timestamp: string, body: string): string {
  return `${timestamp}.${body}`;
}

type HeaderSource = Headers | Record<string, string | string[] | undefined>;

function header(headers: HeaderSource, name: string): string | undefined {
  if (typeof (headers as Headers).get === "function") {
    return (headers as Headers).get(name) ?? undefined;
  }
  const wanted = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === wanted) {
      return Array.isArray(value) ? value[0] : value;
    }
  }
  return undefined;
}

export type VerifyWebhookInput = {
  /** The raw request body, exactly as received (not re-serialised JSON). */
  body: string;
  /** The request's headers: a `Headers` object or a plain object (any case). */
  headers: HeaderSource;
  /** The secret the adapter was created with. */
  secret: string;
  /** How old a request may be, in seconds (default 300). */
  toleranceSeconds?: number;
  /** The current time in milliseconds (default `Date.now()`), for tests. */
  now?: number;
};

export type VerifyWebhookResult =
  | { valid: true; idempotencyKey?: string }
  | {
      valid: false;
      reason: "missing-signature" | "missing-timestamp" | "bad-signature" | "stale";
    };

/**
 * Checks a request from the webhook adapter: the signature (compared in
 * constant time) and the timestamp, which it covers. A request older than
 * `toleranceSeconds` is refused, so a captured one cannot be sent later.
 * Within that window, store `idempotencyKey` and ignore one you have seen:
 * that stops a replay and a retried delivery alike.
 */
export function verifyWebhook(input: VerifyWebhookInput): VerifyWebhookResult {
  if (!input.secret) {
    throw new Error("verifyWebhook needs the webhook secret: is its environment variable set?");
  }
  const signature = header(input.headers, "X-FieldCraft-Signature");
  if (!signature) {
    return { valid: false, reason: "missing-signature" };
  }
  const timestamp = header(input.headers, "X-FieldCraft-Timestamp");
  if (!timestamp) {
    return { valid: false, reason: "missing-timestamp" };
  }
  const expected = Buffer.from(
    `sha256=${signPayload(signedContent(timestamp, input.body), input.secret)}`,
  );
  const given = Buffer.from(signature);
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) {
    return { valid: false, reason: "bad-signature" };
  }
  const sentAt = Date.parse(timestamp);
  const tolerance = (input.toleranceSeconds ?? 300) * 1000;
  if (!Number.isFinite(sentAt) || Math.abs((input.now ?? Date.now()) - sentAt) > tolerance) {
    return { valid: false, reason: "stale" };
  }
  const key = header(input.headers, "Idempotency-Key");
  return key ? { valid: true, idempotencyKey: key } : { valid: true };
}
