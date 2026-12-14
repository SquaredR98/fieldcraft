import { buildEnquirySchema } from "@/lib/home/build-enquiry";

const KINDS = new Set<string>(
  buildEnquirySchema.sections[0].questions[0].options?.map((o) => String(o.value)) ?? [],
);

/** The enquiry's "kind" answer if it is one of the form's options, else "other". */
export function enquiryKind(value: unknown): string {
  return typeof value === "string" && KINDS.has(value) ? value : "other";
}
