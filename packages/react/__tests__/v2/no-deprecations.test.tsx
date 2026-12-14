import { describe, it, expect, vi, afterEach } from "vitest";
import { render } from "@testing-library/react";
import type { FormEngineSchema } from "@squaredr/fieldcraft";
import * as reactEntry from "../../src";
import { FormEngineRenderer } from "../../src/components/FormEngineRenderer";
import { defaultRegistry } from "../../src/registry/default-registry";
import { __resetDevWarnings } from "../../src/utils/dev-warnings";

// The field split was cancelled (owner, 2026-11-25): every field type stays in
// the package. 1.x still warned that 19 of them would be removed; 2.0 drops
// the notices and the exports that described the split.

// Choice fields are invalid without options.
const NEEDS_OPTIONS = new Set(["single_select", "multi_select", "dropdown", "ranking"]);
const OPTIONS = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
];

function schemaWith(type: string): FormEngineSchema {
  return {
    id: `nodep-${type}`,
    version: "1.0.0",
    title: "No deprecations",
    submitAction: { type: "callback" },
    settings: { displayMode: "classic", showProgress: false },
    sections: [
      {
        id: "s1",
        title: "S",
        questions: [
          { id: "q", type, label: "Q", ...(NEEDS_OPTIONS.has(type) && { options: OPTIONS }) },
        ],
      },
    ],
  } as unknown as FormEngineSchema;
}

afterEach(() => {
  vi.restoreAllMocks();
  __resetDevWarnings();
});

describe("the cancelled field split leaves nothing behind", () => {
  it("keeps all 44 field types registered", () => {
    expect(Object.keys(defaultRegistry)).toHaveLength(44);
  });

  it.each(Object.keys(defaultRegistry))("renders %s without a deprecation notice", (type) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<FormEngineRenderer schema={schemaWith(type)} onSubmit={vi.fn()} />);

    const notices = warn.mock.calls.map((c) => String(c[0])).filter((m) => /deprecat/i.test(m));
    expect(notices).toEqual([]);
  });

  it("no longer exports the split's lists or its removal date", () => {
    const names = Object.keys(reactEntry);

    expect(names).not.toContain("DEPRECATED_FIELD_TYPES");
    expect(names).not.toContain("REPLACED_FIELD_TYPES");
    expect(names).not.toContain("DEPRECATION_REMOVAL_DATE");
  });
});

describe("an unsupported type still tells the developer what to do", () => {
  it("points at the 2.0 import and renderer", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<FormEngineRenderer schema={schemaWith("not_a_real_type")} onSubmit={vi.fn()} />);

    const text = warn.mock.calls.map((c) => String(c[0])).join("\n");
    expect(text).toContain('from "@squaredr/fieldcraft/react"');
    expect(text).toContain("<FormRenderer engine={engine} components={components} />");
    expect(text).not.toMatch(/scheduled for removal|fieldcraft-react"/);
  });
});
