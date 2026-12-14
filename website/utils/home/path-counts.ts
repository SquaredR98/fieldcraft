const answered = (v: unknown) =>
  v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0);

/** Answers that would be sent (on the path) and answers kept aside (off it). */
export function pathCounts(values: Record<string, unknown>, active: Record<string, unknown>) {
  const all = Object.keys(values).filter((k) => answered(values[k])).length;
  const sent = Object.keys(active).filter((k) => answered(active[k])).length;
  return { sent, kept: all - sent };
}
