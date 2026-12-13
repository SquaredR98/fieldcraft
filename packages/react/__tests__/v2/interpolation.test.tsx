import { describe, it, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer, useInterpolate, type FieldProps, type LayoutInput } from "../../src";

// L4.4 (owner, 2026-12-13; CORE-19): {{field}} in labels, help text,
// placeholders, display content and section titles, kept live and escaped
// for the text's format.

function draw(
  questions: unknown[],
  opts: { displayMode?: string; layout?: LayoutInput; sectionTitle?: string; components?: object } = {},
) {
  const schema = {
    id: "i",
    version: "1.0.0",
    title: "Intake",
    submitAction: { type: "callback" },
    settings: { displayMode: opts.displayMode ?? "classic" },
    sections: [{ id: "s", title: opts.sectionTitle ?? "Section", questions }],
  } as unknown as FormEngineSchema;
  const engine = createEngine(schema, { telemetry: false });
  const view = render(
    <FormRenderer engine={engine} layout={opts.layout} components={opts.components as never} />,
  );
  return { engine, ...view };
}

const name = { id: "name", type: "short_text", label: "Name" };

describe("{{field}} in the renderer", () => {
  it("keeps a label up to date as the answer changes", () => {
    draw([name, { id: "why", type: "long_text", label: "Why, {{name|friend}}?" }]);
    expect(screen.getByLabelText(/^Why, friend\?/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: "Ada" } });
    expect(screen.getByLabelText(/^Why, Ada\?/)).toBeInTheDocument();
  });

  it("fills help text and placeholders", () => {
    draw([
      name,
      { id: "note", type: "short_text", label: "Note", helpText: "For {{name}}", placeholder: "Hi {{name}}" },
    ]);
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: "Ada" } });
    expect(screen.getByText("For Ada")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Hi Ada")).toBeInTheDocument();
  });

  it("never lets an answer become markup in a Markdown label", () => {
    const { container } = draw([
      name,
      { id: "q", type: "short_text", label: "**Hello** {{name}}", labelFormat: "markdown" },
    ]);
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: "[x](https://evil.test) <b>y</b>" } });
    const label = container.querySelector("[data-field-id='q'] [data-slot='field-label']")!;
    expect(label.querySelector("strong")).toHaveTextContent("Hello");
    expect(label.querySelector("a")).toBeNull();
    expect(label.querySelector("b")).toBeNull();
    expect(label).toHaveTextContent("[x](https://evil.test) <b>y</b>");
  });

  it("fills a display field's content, on a screen of its own", () => {
    draw(
      [
        name,
        {
          id: "thanks",
          type: "info_block",
          label: "Thanks",
          step: true,
          config: { type: "info_block", content: "Thanks, {{name}}." },
        },
      ],
      { displayMode: "conversational" },
    );
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: "Ada" } });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Thanks, Ada.")).toBeInTheDocument();
  });

  it("fills section and chapter titles", () => {
    const { container } = draw([name], {
      displayMode: "stepped",
      layout: "focus",
      sectionTitle: "About {{name|you}}",
    });
    expect(container.querySelector("[data-slot='form-header']")).toHaveTextContent("About you");
    expect(screen.getByRole("heading", { name: "About you" })).toBeInTheDocument();
  });

  it("is there for your own components", () => {
    function Echo({ field }: FieldProps) {
      const fill = useInterpolate();
      return <p data-testid="echo">{fill(`${field.label}: {{name|none}}`)}</p>;
    }
    draw([name, { id: "echo", type: "hidden", label: "Echo" }], { components: { hidden: Echo } });
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: "Ada" } });
    expect(screen.getByTestId("echo")).toHaveTextContent("Echo: Ada");
  });
});
