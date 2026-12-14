import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer } from "../../src";

// Two forms on one page (a sign-in and a newsletter, a page of demos) must not
// share DOM ids: each label, description and error points inside its own form.

const schema = {
  id: "twice",
  version: "1.0.0",
  title: "Twice",
  submitAction: { type: "callback" },
  settings: { displayMode: "classic", allowDraftSave: false },
  sections: [
    {
      id: "s",
      title: "S",
      questions: [
        { id: "name", type: "short_text", label: "Name", helpText: "Your full name", required: true },
        { id: "email", type: "email", label: "Email" },
        {
          id: "plan",
          type: "single_select",
          label: "Plan",
          options: [
            { value: "a", label: "A" },
            { value: "b", label: "B" },
          ],
        },
        { id: "agree", type: "boolean", label: "I agree" },
      ],
    },
  ],
} as unknown as FormEngineSchema;

function twoForms() {
  const { container } = render(
    <>
      <div data-form="one">
        <FormRenderer engine={createEngine(schema, { telemetry: false })} />
      </div>
      <div data-form="two">
        <FormRenderer engine={createEngine(schema, { telemetry: false })} />
      </div>
    </>,
  );
  return container;
}

describe("two forms on one page", () => {
  it("share no DOM id", async () => {
    const container = twoForms();
    await new Promise((r) => setTimeout(r, 50));
    const ids = [...container.querySelectorAll("[id]")].map((el) => el.id);
    const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
    expect(ids.length).toBeGreaterThan(4);
    expect(dupes).toEqual([]);
  });

  it("point every label and description inside their own form", async () => {
    const container = twoForms();
    await new Promise((r) => setTimeout(r, 50));
    for (const form of container.querySelectorAll<HTMLElement>("[data-form]")) {
      const inside = (id: string) => form.querySelector(`#${CSS.escape(id)}`) !== null;
      for (const label of form.querySelectorAll("label[for]")) {
        expect(inside(label.getAttribute("for")!), `label for=${label.getAttribute("for")}`).toBe(true);
      }
      for (const el of form.querySelectorAll("[aria-describedby], [aria-labelledby]")) {
        const refs = `${el.getAttribute("aria-describedby") ?? ""} ${el.getAttribute("aria-labelledby") ?? ""}`
          .split(/\s+/)
          .filter(Boolean);
        for (const ref of refs) expect(inside(ref), `aria ref ${ref}`).toBe(true);
      }
    }
  });
});
