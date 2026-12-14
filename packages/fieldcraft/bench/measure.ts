import { gzipSync } from "node:zlib";
import type { FormEngineSchema } from "../src";
import { compile, firstStepContent } from "../src/flow";

export type Size = { raw: number; gz: number };
export type Measurement = { schema: Size; flow: Size; content: Size; firstStep: Size };

/** Bytes as JSON, and as gzip would send it. */
export function sizeOf(value: unknown): Size {
  const json = JSON.stringify(value);
  return { raw: Buffer.byteLength(json), gz: gzipSync(json).length };
}

const add = (a: Size, b: Size): Size => ({ raw: a.raw + b.raw, gz: a.gz + b.gz });

/** Sizes of the full schema, its flow map and content, and the first-step payload. */
export function measure(schema: FormEngineSchema): Measurement {
  const { flow, content } = compile(schema);
  const flowSize = sizeOf(flow);
  return {
    schema: sizeOf(schema),
    flow: flowSize,
    content: sizeOf(content),
    // Two files, each compressed separately, as a browser would fetch them.
    firstStep: add(flowSize, sizeOf(firstStepContent(flow, content))),
  };
}
