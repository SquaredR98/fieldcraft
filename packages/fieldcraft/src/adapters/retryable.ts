/**
 * Whether a failed request is worth sending again: no answer at all (network
 * error, timeout), a server error, 408 or 429. Any other 4xx means the request
 * itself was refused, and repeating it cannot succeed.
 */
export function isRetryableStatus(status: number | undefined): boolean {
  return status === undefined || status === 408 || status === 429 || status >= 500;
}
