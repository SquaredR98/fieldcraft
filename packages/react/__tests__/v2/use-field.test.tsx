import { describe, it, expect } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { createEngine, type FormEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { useField } from "../../src";

// useField(engine, id) (owner, 2026-12-13: the headless level of "own every
// part"): everything a hand-built field needs from one hook, with the same
// label / help / error ids as the built-in fields, so a custom field is as
// accessible as ours without knowing how ours are wired.

const schema = {
  id: "uf",
  version: "1.0.0",
  title: "Use field",
  submitAction: { type: "callback" },
  settings: { displayMode: "classic" },
  sections: [
    {
      id: "s",
      title: "S",
      questions: [
        { id: "name", type: "short_text", label: "Your name" },
        {
          id: "email",
          type: "email",
          label: "Email for {{name}}",
          helpText: "We reply here",
          required: true,
          validation: [{ type: "minLength", value: 6, message: "Too short", severity: "warning" }],
        },
        {
          id: "plan",
          type: "single_select",
          label: "Plan",
          options: [{ value: "free", label: "Free" }, { value: "team", label: "Team" }],
          showIf: { field: "name", operator: "isNotEmpty" },
        },
      ],
    },
  ],
} as unknown as FormEngineSchema;

function EmailField({ engine }: { engine: FormEngine }) {
  const f = useField(engine, "email");
  return (
    <div>
      <label {...f.labelProps}>{f.label}</label>
      <input {...f.inputProps} value={(f.value as string) ?? ""} onChange={(e) => f.setValue(e.target.value)} />
      {f.helpText && <p {...f.helpProps}>{f.helpText}</p>}
      {f.error && <p {...f.errorProps}>{f.error}</p>}
      {f.notices.map((n) => (
        <p key={n.message}>{n.message}</p>
      ))}
    </div>
  );
}

function PlanField({ engine }: { engine: FormEngine }) {
  const f = useField(engine, "plan");
  if (!f.visible) return null;
  return (
    <div {...f.groupProps}>
      <span {...f.groupLabelProps}>{f.label}</span>
      {f.options.map((o) => (
        <label key={o.value}>
          <input type="radio" name="plan" checked={f.value === o.value} onChange={() => f.setValue(o.value)} />
          {o.label}
        </label>
      ))}
    </div>
  );
}

const make = () => createEngine(schema, { telemetry: false });

describe("useField", () => {
  it("gives the label, filled in, tied to the input", () => {
    const engine = make();
    render(<EmailField engine={engine} />);
    act(() => engine.setValue("name", "Ada"));
    expect(screen.getByLabelText("Email for Ada")).toBe(screen.getByRole("textbox"));
  });

  it("reads and writes the value through the engine", () => {
    const engine = make();
    render(<EmailField engine={engine} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "a@b.co" } });
    expect(engine.getState().values.email).toBe("a@b.co");
    expect(screen.getByRole("textbox")).toHaveValue("a@b.co");
  });

  it("links the help text and marks it required", () => {
    render(<EmailField engine={make()} />);
    const input = screen.getByRole("textbox");
    expect(input).toHaveAccessibleDescription("We reply here");
    expect(input).toBeRequired();
  });

  it("shows the error only once the field is left, linked and marked invalid", () => {
    render(<EmailField engine={make()} />);
    const input = screen.getByRole("textbox");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(input).not.toHaveAttribute("aria-invalid");
    fireEvent.blur(input);
    const alert = screen.getByRole("alert");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input.getAttribute("aria-describedby")).toContain(alert.id);
  });

  it("errors lists every message; error is the first, to show", () => {
    const engine = make();
    let seen: { errors: string[]; error?: string } = { errors: [] };
    function Probe() {
      const f = useField(engine, "email");
      seen = { errors: f.errors, error: f.error };
      return null;
    }
    render(<Probe />);
    expect(seen).toEqual({ errors: [], error: undefined });
    act(() => engine.setValue("email", ""));
    expect(seen.errors.length).toBeGreaterThan(0);
    expect(seen.error).toBe(seen.errors[0]);
  });

  it("shows non-blocking notices after the field is left", () => {
    render(<EmailField engine={make()} />);
    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "a@b" } });
    fireEvent.blur(input);
    expect(screen.getByText("Too short")).toBeInTheDocument();
  });

  it("follows visibility, and gives options and a named group", () => {
    const engine = make();
    render(<PlanField engine={engine} />);
    expect(screen.queryByRole("group")).toBeNull();
    act(() => engine.setValue("name", "Ada"));
    expect(screen.getByRole("group", { name: "Plan" })).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(2);
    fireEvent.click(screen.getByLabelText("Team"));
    expect(engine.getState().values.plan).toBe("team");
  });

  it("redraws only when its own field changes", () => {
    const engine = make();
    let renders = 0;
    function Counted() {
      renders++;
      useField(engine, "plan");
      return null;
    }
    render(<Counted />);
    const before = renders;
    act(() => engine.setValue("email", "someone@example.com"));
    expect(renders).toBe(before);
    act(() => engine.setValue("name", "Ada"));
    expect(renders).toBeGreaterThan(before);
  });
});

// Found by the acceptance kit (2026-12-13): a field passed through
// `components` had no engine to give useField, and with <Form schema> the app
// never holds one. Inside a form, useField(id) takes the form's engine.
describe("useField inside a form", () => {
  it("useField(id) uses the form's own engine, even with <Form schema>", async () => {
    const { Form } = await import("../../src");
    const seen: unknown[] = [];
    function Mine({ field }: { field: { id: string } }) {
      const f = useField(field.id);
      seen.push(f.label);
      return <input {...f.inputProps} value={(f.value as string) ?? ""} onChange={(e) => f.setValue(e.target.value)} />;
    }
    render(<Form schema={schema} telemetry={false} components={{ email: Mine as never }} />);
    expect(seen).toContain("Email for ");
    const input = document.querySelector('[id$="email"]') as HTMLInputElement;
    fireEvent.change(input, { target: { value: "a@b.co" } });
    expect(input).toHaveValue("a@b.co");
  });

  it("outside a form without an engine, it says what to pass", () => {
    function Lost() {
      useField("email");
      return null;
    }
    expect(() => render(<Lost />)).toThrow(/useField\(engine, id\)/);
  });
});
