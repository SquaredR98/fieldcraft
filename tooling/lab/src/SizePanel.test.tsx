import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { compile, firstStepContent, type FormEngineSchema } from "@squaredr/fieldcraft";
import type { Scenario } from "@squaredr/fieldcraft-scenarios";
import { measureSchema, type Gzip } from "./sizes";
import { SizePanel } from "./components/SizePanel";
import { LabView } from "./LabView";
import { openDetails } from "./lab-test-utils";

// A fake gzip keeps every figure predictable: compressed = a third, rounded up.
const fakeGzip: Gzip = async (bytes) => Math.ceil(bytes.length / 3);
const bytes = (v: unknown) => new TextEncoder().encode(JSON.stringify(v)).length;

function schema(id: string, labels: string[]): FormEngineSchema {
  return {
    id,
    version: "1.0.0",
    title: id,
    submitAction: { type: "callback" },
    settings: { displayMode: "conversational" },
    sections: [
      {
        id: "s",
        title: "Section",
        questions: labels.map((label, i) => ({ id: `q${i}`, type: "short_text", label })),
      },
    ],
  } as FormEngineSchema;
}

const small = schema("small", ["What is your name?", "Where do you live?"]);
const large = schema(
  "large",
  Array.from({ length: 40 }, (_, i) => `A much longer question number ${i}?`),
);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("measureSchema", () => {
  it("measures schema, flow map, content and the first step, raw and gzipped", async () => {
    const sizes = await measureSchema(small, fakeGzip);
    const { flow, content } = compile(small);

    expect(sizes.schema.raw).toBe(bytes(small));
    expect(sizes.flow.raw).toBe(bytes(flow));
    expect(sizes.content.raw).toBe(bytes(content));
    expect(sizes.flow.gz).toBe(Math.ceil(bytes(flow) / 3));
  });

  it("counts the first step as two files: the flow map plus the first step's content", async () => {
    const sizes = await measureSchema(small, fakeGzip);
    const { flow, content } = compile(small);
    const step = firstStepContent(flow, content);

    expect(sizes.firstStep.raw).toBe(bytes(flow) + bytes(step));
    expect(sizes.firstStep.gz).toBe(Math.ceil(bytes(flow) / 3) + Math.ceil(bytes(step) / 3));
  });

  it("leaves gzip out when the browser has no compressor", async () => {
    const sizes = await measureSchema(small, undefined);
    expect(sizes.schema.gz).toBeUndefined();
    expect(sizes.schema.raw).toBe(bytes(small));
  });
});

describe("SizePanel", () => {
  const panel = () => within(screen.getByRole("region", { name: "Sizes" }));

  it("shows a row for each payload, with its share of the full schema", async () => {
    render(<SizePanel schema={small} gzip={fakeGzip} />);

    for (const label of ["Full schema", "Flow map", "Content", "First step"]) {
      expect(await panel().findByText(label)).toBeInTheDocument();
    }
    expect(panel().getByText("100%")).toBeInTheDocument();
  });

  it("recomputes when the scenario changes", async () => {
    const { rerender } = render(<SizePanel schema={small} gzip={fakeGzip} />);
    const before = (await panel().findByTestId("schema-raw")).textContent;

    rerender(<SizePanel schema={large} gzip={fakeGzip} />);

    await vi.waitFor(() => expect(panel().getByTestId("schema-raw").textContent).not.toBe(before));
  });

  it("says so when gzip is unavailable, and still shows raw sizes", async () => {
    render(<SizePanel schema={small} gzip={undefined} />);

    expect(await panel().findByText(/gzip unavailable/i)).toBeInTheDocument();
    expect(panel().getByTestId("schema-raw").textContent).not.toBe("");
  });

  it("makes no network calls", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    render(<SizePanel schema={large} gzip={fakeGzip} />);
    await panel().findByText("First step");

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("LabView", () => {
  it("shows the size panel for the open scenario", async () => {
    // Scenarios are typed by the 1.x schema (they run on both engines); this
    // fixture is a 2.0 schema, which holds the same data.
    const scenario: Scenario = {
      id: "sized",
      title: "Sized",
      schema: small as unknown as Scenario["schema"],
      steps: [],
    };
    render(<LabView scenarios={[scenario]} />);
    openDetails("Sizes");

    expect(await screen.findByRole("region", { name: "Sizes" })).toBeInTheDocument();
  });
});
