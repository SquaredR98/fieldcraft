/**
 * Whether a failed request is worth sending again: no answer at all (network
 * error, timeout), a server error, 408 or 429. Any other 4xx means the request
 * itself was refused, and repeating it cannot succeed.
 */
export function isRetryableStatus(status: number | undefined): boolean {
  return status === undefined || status === 408 || status === 429 || status >= 500;
}

/**
 * Requests are sent with `redirect: "manual"`: following a redirect would
 * carry their headers (an API key, a token) to another address. A redirect
 * is then a failure, and a final one: the same request redirects again.
 */
export function redirectError(res: { status: number; type?: string }): Error | undefined {
  if (res.type !== "opaqueredirect" && (res.status < 300 || res.status >= 400)) {
    return undefined;
  }
  const error = new Error(
    `The endpoint redirected${res.status ? ` (${res.status})` : ""}. Requests do not follow ` +
      "redirects, which would carry their headers to another address: use the final URL.",
  );
  (error as Error & { status: number }).status = res.status;
  return error;
}
