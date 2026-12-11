import { gzipSync } from "node:zlib";
import type { FormEngineSchema } from "../src";
import { compile, type ContentPack, type FlowMap } from "../src/flow";

export type Size = { raw: number; gz: number };
export type Measurement = { schema: Size; flow: Size; content: Size; firstStep: Size };

/** Bytes as JSON, and as gzip would send it. */
export function sizeOf(value: unknown): Size {
  const json = JSON.stringify(value);
  return { raw: Buffer.byteLength(json), gz: gzipSync(json).length };
}

const add = (a: Size, b: Size): Size => ({ raw: a.raw + b.raw, gz: a.gz + b.gz });

/**
 * The content the lean path needs before the form can render: the root and
 * the first step — one question in conversational mode, the first section in
 * stepped mode, everything in classic mode (which has no steps).
 */
export function firstStepContent(flow: FlowMap, content: ContentPack): ContentPack {
  if (flow.m === 0) {
    return content;
  }
  const first = flow.s[0];
  const positions = flow.m === 2 ? first.q.slice(0, 1) : first.q;
  const ids = positions.map((pos) => flow.k[flow.q[pos].i]);
  const sectionId = flow.k[first.i];
  return {
    ...content,
    sections: { [sectionId]: content.sections[sectionId] },
    items: Object.fromEntries(ids.map((id) => [id, content.items[id]])),
  };
}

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
