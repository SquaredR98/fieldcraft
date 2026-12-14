export type BuildEnquiry = { kind: string; name: string; email: string; message: string };

const KINDS = new Set(['intake', 'application', 'onboarding', 'other']);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A submitted enquiry, checked and trimmed; null when it is not a valid one. */
export function parseEnquiry(values: unknown): BuildEnquiry | null {
  if (!values || typeof values !== 'object') return null;
  const v = values as Record<string, unknown>;
  const text = (key: string, max: number) =>
    typeof v[key] === 'string' ? (v[key] as string).trim().slice(0, max) : '';
  const enquiry = {
    kind: text('kind', 40),
    name: text('name', 120),
    email: text('email', 200),
    message: text('message', 4000),
  };
  if (!KINDS.has(enquiry.kind) || !enquiry.name || !EMAIL.test(enquiry.email)) return null;
  return enquiry;
}

/** The plain-text email the maintainer receives. */
export function enquiryText(e: BuildEnquiry): string {
  return [`Kind: ${e.kind}`, `Name: ${e.name}`, `Email: ${e.email}`, '', e.message || '(no message)'].join('\n');
}
