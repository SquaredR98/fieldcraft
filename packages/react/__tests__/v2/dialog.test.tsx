import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormDialog, FormRenderer, layouts } from "../../src";

// L6 dialog / drawer (owner, 2026-12-13: both): a layout that fits inside
// any modal (header and buttons pinned inside it, the fields scrolling
// between), and a ready FormDialog (centred, or a drawer on the right).

const schema = {
  id: "dlg",
  version: "1.0.0",
  title: "Quick add",
  submitAction: { type: "callback" },
  settings: { displayMode: "stepped" },
  sections: [
    { id: "a", title: "Contact", questions: [{ id: "name", type: "short_text", label: "Name" }] },
    { id: "b", title: "Notes", questions: [{ id: "notes", type: "long_text", label: "Notes" }] },
  ],
} as unknown as FormEngineSchema;

function Form() {
  const engine = createEngine(schema, { telemetry: false });
  return <FormRenderer engine={engine} layout="dialog" />;
}

describe("the dialog layout", () => {
  it("pins the header and buttons inside its container", () => {
    expect(layouts.dialog).toMatchObject({ shell: "dialog", header: "pinned", navigation: "sticky" });
  });

  it("fills its container and keeps the title and step in its header", () => {
    const { container } = render(<Form />);
    expect(container.querySelector("form")).toHaveClass("fc-form--dialog");
    expect(container.querySelector("[data-slot='form-header']")).toHaveTextContent("Step 1 of 2");
  });

  it("the CSS pins inside the container, not to the screen", () => {
    const css = readFileSync(resolve(__dirname, "../../src/styles/formengine.css"), "utf8");
    const rules = css.slice(css.indexOf('layout "dialog"'));
    expect(rules).toMatch(/\.fc-form--dialog \.fc-nav--sticky \{[^}]*position: sticky/);
    expect(rules).toMatch(/\.fc-form--dialog \.fc-form-header \{[^}]*position: sticky/);
  });
});

describe("FormDialog", () => {
  it("renders nothing while closed", () => {
    render(
      <FormDialog open={false} onOpenChange={() => {}} title="Quick add">
        <Form />
      </FormDialog>,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("is a named dialog holding the form", () => {
    render(
      <FormDialog open onOpenChange={() => {}} title="Quick add" description="Adds a contact.">
        <Form />
      </FormDialog>,
    );
    const dialog = screen.getByRole("dialog", { name: "Quick add" });
    expect(dialog).toHaveAccessibleDescription("Adds a contact.");
    expect(dialog.querySelector("form")).not.toBeNull();
    expect(dialog).toHaveAttribute("data-side", "center");
  });

  it("puts focus on the first field, not the close button", () => {
    render(
      <FormDialog open onOpenChange={() => {}} title="Quick add">
        <Form />
      </FormDialog>,
    );
    expect(document.activeElement).toBe(screen.getByLabelText(/^Name/));
  });

  it("renders into the container you give it", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    render(
      <FormDialog open onOpenChange={() => {}} title="Quick add" container={host}>
        <Form />
      </FormDialog>,
    );
    expect(host).toContainElement(screen.getByRole("dialog"));
    host.remove();
  });

  it("opens as a drawer on the right", () => {
    render(
      <FormDialog open onOpenChange={() => {}} title="Quick add" side="right">
        <Form />
      </FormDialog>,
    );
    expect(screen.getByRole("dialog")).toHaveAttribute("data-side", "right");
  });

  it("closes with Escape and with its close button", () => {
    const onOpenChange = vi.fn();
    render(
      <FormDialog open onOpenChange={onOpenChange} title="Quick add">
        <Form />
      </FormDialog>,
    );
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    onOpenChange.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });
});
