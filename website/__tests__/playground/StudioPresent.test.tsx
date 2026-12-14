import { describe, it, expect } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { openScenario } from "./harness";
import { checkout } from "@/lib/playground/showcase";


const open = () => openScenario(checkout);

const pathNav = () => screen.getByRole("navigation", { name: "Path" });
const chip = (name: string) => within(pathNav()).getByRole("button", { name: new RegExp(`^${name}`) });
const form = () => screen.getByRole("region", { name: "Form" });
const press = (name: string) => fireEvent.click(within(form()).getByRole("button", { name }));
const type = (label: string, text: string) =>
  fireEvent.change(within(form()).getByLabelText(new RegExp(`^${label}`)), { target: { value: text } });
const choose = (label: string) => fireEvent.click(within(form()).getByRole("radio", { name: label }));
const tab = (name: string) => fireEvent.click(screen.getByRole("tab", { name }));
const panel = () => screen.getByRole("tabpanel");

describe("one control surface", () => {
  it("the form's buttons are the only way forward", () => {
    open();
    expect(screen.getAllByRole("button", { name: "Next" })).toHaveLength(1);
    expect(screen.queryByRole("button", { name: /play|next step|step forward/i })).toBeNull();
  });

  it("the form's Next moves the path", () => {
    open();
    expect(chip("About you")).toHaveAttribute("aria-current", "step");
    type("Full name", "Priya Shah");
    press("Next");
    expect(chip("Buying for")).toHaveAttribute("aria-current", "step");
    expect(chip("About you")).not.toHaveAttribute("aria-current");
  });

  it("a step not reached cannot be opened from the path", () => {
    open();
    expect(chip("Review")).toBeDisabled();
    expect(chip("Buying for")).toBeDisabled();
  });

  it("the path jumps back through the engine, and the log names who did what", () => {
    open();
    type("Full name", "Priya Shah");
    press("Next");
    fireEvent.click(chip("About you"));
    expect(chip("About you")).toHaveAttribute("aria-current", "step");
    expect(within(form()).getByLabelText(/^Full name/)).toHaveValue("Priya Shah");

    tab("Log");
    const rows = within(panel()).getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent('goToStep("about")');
    expect(rows[0]).toHaveAttribute("data-source", "path");
    const next = rows.find((r) => r.textContent?.includes("nextSection()"));
    expect(next).toHaveAttribute("data-source", "form");
  });
});

describe("a step that appears by answer", () => {
  it("waits on an answer before anyone has chosen, and is skipped once ruled out", () => {
    open();
    expect(chip("Company")).toHaveTextContent(/waiting on an answer/i);
    type("Full name", "Priya Shah");
    press("Next");
    choose("Myself");
    expect(chip("Company")).toHaveTextContent(/skipped by logic/i);
  });

  function toCompany() {
    open();
    type("Full name", "Priya Shah");
    press("Next");
    choose("My business");
    press("Next");
    type("Company name", "Northwind Labs");
  }

  it("joins the path when chosen, and leaves it when the answer changes", () => {
    toCompany();
    expect(chip("Company")).toHaveAttribute("aria-current", "step");
    press("Back");
    choose("Myself");
    expect(chip("Company")).toHaveTextContent(/skipped/i);
    expect(chip("Company")).toBeDisabled();
  });

  it("holds the answers of a step that left the path, and does not count them as active", () => {
    toCompany();
    press("Back");
    choose("Myself");
    tab("Values");
    const active = within(panel()).getByRole("region", { name: /active/i });
    const held = within(panel()).getByRole("region", { name: /held/i });
    expect(active).not.toHaveTextContent("Northwind Labs");
    expect(held).toHaveTextContent("Northwind Labs");
  });

  it("changing back brings the answers back", () => {
    toCompany();
    press("Back");
    choose("Myself");
    choose("My business");
    press("Next");
    expect(within(form()).getByLabelText(/^Company name/)).toHaveValue("Northwind Labs");
  });
});

describe("submit", () => {
  it("shows what was actually sent", async () => {
    open();
    type("Full name", "Priya Shah");
    press("Next");
    choose("My business");
    press("Next");
    type("Company name", "Northwind Labs");
    press("Back");
    choose("Myself");
    press("Next");
    press("Submit");
    tab("Values");
    const sent = await waitFor(() => within(panel()).getByRole("region", { name: "Sent" }));
    expect(sent).toHaveTextContent("Priya Shah");
    expect(sent).not.toHaveTextContent("Northwind Labs");
  });
});

describe("present", () => {
  it("shows the same form at the same step, and says what just happened", () => {
    const { go } = open();
    type("Full name", "Priya Shah");
    press("Next");
    go("present");
    expect(screen.queryByRole("navigation", { name: "Path" })).toBeNull();
    expect(within(form()).getByRole("radio", { name: "Myself" })).toBeInTheDocument();
    expect(screen.getByRole("status", { name: "What just happened" })).toHaveTextContent("Moved on to “Buying for”.");

    choose("Myself");
    expect(screen.getByRole("status", { name: "What just happened" })).toHaveTextContent("Answered “Who is this order for?”.");

    go("studio");
    expect(chip("Buying for")).toHaveAttribute("aria-current", "step");
  });
});

describe("stage controls", () => {
  it("Restart starts the form over", () => {
    open();
    type("Full name", "Priya Shah");
    press("Next");
    fireEvent.click(screen.getByRole("button", { name: "Restart" }));
    expect(chip("About you")).toHaveAttribute("aria-current", "step");
    expect(within(form()).getByLabelText(/^Full name/)).toHaveValue("");
  });

  it("the device switch resizes the frame", () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Phone" }));
    expect(screen.getByRole("button", { name: "Phone" })).toHaveAttribute("aria-pressed", "true");
    expect(form().closest("[data-device]")).toHaveAttribute("data-device", "phone");
  });
});

describe("routes", () => {
  it("the view switch links each view, keeping this scenario", () => {
    const { go } = open();
    const link = (name: string) => screen.getByRole("link", { name });
    expect(link("Studio")).toHaveAttribute("href", `/playground/${checkout.id}`);
    expect(link("Studio")).toHaveAttribute("aria-current", "page");
    expect(link("Present")).toHaveAttribute("href", `/playground/${checkout.id}/present`);
    expect(link("Layouts")).toHaveAttribute("href", "/playground/layouts");
    go("present");
    expect(link("Present")).toHaveAttribute("aria-current", "page");
  });

  it("each scenario in the list is a link to its own page", () => {
    open();
    const list = within(screen.getByRole("navigation", { name: "Scenarios" }));
    const item = list.getByRole("link", { name: /Checkout/ });
    expect(item).toHaveAttribute("href", `/playground/${checkout.id}`);
    expect(item).toHaveAttribute("aria-current", "page");
  });
});
