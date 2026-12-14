import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import type { FormEngineSchema } from "@squaredr/fieldcraft-core";
import { FormEngineRenderer } from "../src/components/FormEngineRenderer";
import { __resetDeprecationWarnings } from "../src/utils/deprecations";

/**
 * What a form does when a schema names a field type nothing is registered for.
 *
 * This path is effectively unreachable today — every type is in
 * `defaultRegistry`. It becomes reachable the moment any field type leaves
 * that registry, and the thing it must never do is show an internal type name
 * to the person filling in the form.
 */

function schemaWith(type: string): FormEngineSchema {
  return {
    id: "unsupported",
    version: "1.0.0",
    submitAction: { type: "callback" },
    title: "Unsupported",
    settings: { displayMode: "classic", showProgress: false },
    sections: [
      {
        id: "s1",
        title: "S",
        questions: [
          { id: "known", type: "short_text", label: "Your name" },
          { id: "missing", type, label: "Mystery" },
        ],
      },
    ],
  };
}

let warn: ReturnType<typeof vi.spyOn>;
const ORIGINAL_ENV = process.env.NODE_ENV;

beforeEach(() => {
  __resetDeprecationWarnings();
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  warn.mockRestore();
  process.env.NODE_ENV = ORIGINAL_ENV;
});

const messages = () => warn.mock.calls.map((c) => String(c[0])).join("\n");

describe("unsupported field types — what the respondent sees", () => {
  it("renders nothing for the field in production", () => {
    process.env.NODE_ENV = "production";

    const { container } = render(
      <FormEngineRenderer schema={schemaWith("not_a_real_type")} onSubmit={vi.fn()} />,
    );

    expect(container.querySelector("[data-fc-unsupported]")).toBeNull();
    expect(container.textContent).not.toContain("not_a_real_type");
    expect(container.textContent).not.toContain("Unsupported");
  });

  it("still renders the rest of the form", () => {
    process.env.NODE_ENV = "production";

    render(
      <FormEngineRenderer schema={schemaWith("not_a_real_type")} onSubmit={vi.fn()} />,
    );

    // One missing component must not take the form with it.
    expect(screen.getByLabelText(/your name/i)).toBeInTheDocument();
  });

  it("shows a development-only notice in development", () => {
    process.env.NODE_ENV = "development";

    const { container } = render(
      <FormEngineRenderer schema={schemaWith("not_a_real_type")} onSubmit={vi.fn()} />,
    );

    const notice = container.querySelector("[data-fc-unsupported]");
    expect(notice).not.toBeNull();
    expect(notice?.getAttribute("data-fc-unsupported")).toBe("not_a_real_type");
  });

  it("does not announce the notice to assistive technology", () => {
    process.env.NODE_ENV = "development";

    const { container } = render(
      <FormEngineRenderer schema={schemaWith("not_a_real_type")} onSubmit={vi.fn()} />,
    );

    // It carried role="alert", so a screen reader interrupted the respondent
    // with an internal type name. It is a developer notice, not an alert.
    expect(container.querySelector('[role="alert"][data-fc-unsupported]')).toBeNull();
  });
});

describe("unsupported field types — what the developer gets", () => {
  it("warns in development with the type and how to fix it", () => {
    process.env.NODE_ENV = "development";

    render(
      <FormEngineRenderer schema={schemaWith("not_a_real_type")} onSubmit={vi.fn()} />,
    );

    const text = messages();
    expect(text).toContain("not_a_real_type");
    expect(text).toContain("createFieldRegistry");
  });

  it("says the field is scheduled for removal when it is a deprecated type", () => {
    process.env.NODE_ENV = "development";

    // `signature` IS still in defaultRegistry, so this simulates the state
    // after it leaves: a registry entry explicitly set to undefined, which
    // mergeRegistries copies over the default.
    render(
      <FormEngineRenderer
        schema={schemaWith("signature")}
        onSubmit={vi.fn()}
        components={{ signature: undefined } as never}
      />,
    );

    const text = messages();
    expect(text).toContain("No component is registered");
    expect(text).toContain("scheduled for removal");
  });

  it("calls onUnsupportedField with the type and the field id", () => {
    const onUnsupportedField = vi.fn();

    render(
      <FormEngineRenderer
        schema={schemaWith("not_a_real_type")}
        onSubmit={vi.fn()}
        onUnsupportedField={onUnsupportedField}
      />,
    );

    expect(onUnsupportedField).toHaveBeenCalledWith("not_a_real_type", "missing");
  });

  it("fires the callback in production too", () => {
    process.env.NODE_ENV = "production";
    const onUnsupportedField = vi.fn();

    render(
      <FormEngineRenderer
        schema={schemaWith("not_a_real_type")}
        onSubmit={vi.fn()}
        onUnsupportedField={onUnsupportedField}
      />,
    );

    // Silent to the respondent is not silent to the consumer — this is the
    // only signal they get that a schema names something they cannot render.
    expect(onUnsupportedField).toHaveBeenCalledWith("not_a_real_type", "missing");
  });

  it("warns once per type, not once per render", () => {
    process.env.NODE_ENV = "development";

    const { rerender } = render(
      <FormEngineRenderer schema={schemaWith("not_a_real_type")} onSubmit={vi.fn()} />,
    );
    rerender(
      <FormEngineRenderer schema={schemaWith("not_a_real_type")} onSubmit={vi.fn()} />,
    );

    const hits = warn.mock.calls.filter((c) =>
      String(c[0]).includes("No component is registered"),
    );
    expect(hits).toHaveLength(1);
  });
});
