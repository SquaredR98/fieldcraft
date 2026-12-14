import type { ContentPack, FlowMap } from "./types";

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
