import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { validateSchema, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormEngineRenderer } from "../../src/components/FormEngineRenderer";
import { defaultRegistry } from "../../src/registry/default-registry";

// REACT-02, checked in the rendered DOM for every input type: what a screen
// reader gets, not what the source mentions. Each field is drawn with a
// label, help text and `required`, then submitted empty.

const LABEL = "My question";
const OPTIONS = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
];

/** The least config each type needs to draw its real controls. */
const EXTRA: Record<string, Record<string, unknown>> = {
  single_select: { options: OPTIONS },
  multi_select: { options: OPTIONS },
  dropdown: { options: OPTIONS },
  ranking: { options: OPTIONS },
  likert: { config: { type: "likert", labels: ["Disagree", "Neutral", "Agree"] } },
  matrix: {
    config: {
      type: "matrix",
      rows: [{ label: "Row 1", value: "r1" }],
      columns: [{ label: "Col 1", value: "c1" }, { label: "Col 2", value: "c2" }],
    },
  },
  repeater: {
    config: { type: "repeater", fields: [{ id: "name", type: "short_text", label: "Name" }] },
  },
  scoring: {
    config: {
      type: "scoring",
      options: [
        { label: "Low", value: "low", score: 1 },
        { label: "High", value: "high", score: 2 },
      ],
    },
  },
  calculated: { config: { type: "calculated", expression: "1 + 1" } },
  appointment: { config: { type: "appointment", slots: [{ date: "2027-01-04", times: ["09:00"] }] } },
};

/** Types that draw differently by config: each style is its own case. */
const STYLES: [name: string, type: string, extra: Record<string, unknown>][] = [
  ["boolean (toggle)", "boolean", { config: { type: "boolean", style: "toggle" } }],
  ["boolean (checkbox)", "boolean", { config: { type: "boolean", style: "checkbox" } }],
];

/** No respondent-facing control, so nothing to name. */
const NO_CONTROL = new Set(["hidden"]);
/** Read-only results: named, but never required and never in error. */
const READ_ONLY = new Set(["calculated"]);

function schema(type: string, required: boolean, extra = EXTRA[type]): FormEngineSchema {
  return {
    id: `aria-${type}`,
    version: "1.0.0",
    title: "Aria",
    submitAction: { type: "callback" },
    settings: { displayMode: "classic", showProgress: false },
    sections: [
      {
        id: "s1",
        title: "S",
        questions: [{ id: "f1", type, label: LABEL, helpText: "Some help", required, ...extra }],
      },
    ],
  } as unknown as FormEngineSchema;
}

/** Input types: the ones the validator lets carry `required`. */
const inputTypes = Object.keys(defaultRegistry).filter((type) => {
  try {
    validateSchema(schema(type, true));
    return true;
  } catch (error) {
    return !String(error).includes("is a non-input field");
  }
});

type Case = [name: string, type: string, extra: Record<string, unknown> | undefined];
const named: Case[] = [
  ...inputTypes.filter((t) => !NO_CONTROL.has(t)).map((t): Case => [t, t, EXTRA[t]]),
  ...STYLES,
];
const fillable = named.filter(([, type]) => !READ_ONLY.has(type));

const LABELABLE = new Set(["INPUT", "SELECT", "TEXTAREA", "BUTTON", "METER", "OUTPUT", "PROGRESS"]);

/** What a screen reader lands on: a native control, a widget, or a named group of them. */
const ROLES = new Set([
  "group", "radiogroup", "radio", "checkbox", "switch", "slider", "spinbutton",
  "combobox", "listbox", "textbox", "button",
]);
const isControl = (el: Element) =>
  LABELABLE.has(el.tagName) || ROLES.has(el.getAttribute("role") ?? "");

/** The field's controls: what its label names, if it is something a respondent can reach. */
const controls = () => screen.queryAllByLabelText(LABEL, { exact: false }).filter(isControl);

const ids = (el: Element, attr: string) => (el.getAttribute(attr) ?? "").split(/\s+/).filter(Boolean);

function draw(type: string, extra: Record<string, unknown> | undefined) {
  return render(
    <FormEngineRenderer schema={schema(type, !READ_ONLY.has(type), extra)} onSubmit={vi.fn()} />,
  );
}

describe("REACT-02 — every input type, as rendered", () => {
  it("covers all 34 input types", () => {
    expect(inputTypes).toHaveLength(34);
  });

  it.each(named)("%s: no <label for> points at nothing", (_, type, extra) => {
    const { container } = draw(type, extra);
    for (const label of container.querySelectorAll("label[for]")) {
      const target = document.getElementById(label.getAttribute("for")!);
      expect(target, `label for="${label.getAttribute("for")}"`).not.toBeNull();
      expect(LABELABLE.has(target!.tagName), `${target!.tagName} is not labelable`).toBe(true);
    }
  });

  it.each(named)("%s: the field's label names a control", (_, type, extra) => {
    draw(type, extra);
    expect(controls()).not.toHaveLength(0);
  });

  it.each(named)("%s: the help text describes the named control", (_, type, extra) => {
    draw(type, extra);
    expect(controls().some((el) => ids(el, "aria-describedby").some((id) => id.endsWith("f1-help")))).toBe(true);
  });

  it.each(fillable)(
    "%s: a failed submit marks the control invalid and describes it",
    async (_, type, extra) => {
      const { container } = draw(type, extra);
      fireEvent.click(screen.getByRole("button", { name: /submit/i }));

      // Submitting validates asynchronously.
      await waitFor(() => expect(container.querySelector('[id$="f1-error"]'), "error shown").not.toBeNull());
      const announced = controls().filter(
        (el) =>
          el.getAttribute("aria-invalid") === "true" &&
          ids(el, "aria-describedby").some((id) => id.endsWith("f1-error")),
      );
      expect(announced).not.toHaveLength(0);
    },
  );
});
