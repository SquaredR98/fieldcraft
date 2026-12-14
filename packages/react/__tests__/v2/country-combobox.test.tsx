import { describe, it, expect, beforeAll } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer } from "../../src";

// Country is a searchable combobox (owner, 2026-12-12): type to filter,
// arrow keys, Enter to pick, Escape to close, with the ARIA combobox pattern
// so a screen reader follows along. ~250 countries made a plain select
// unusable.

beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => {};
});

function draw(config: Record<string, unknown> = {}) {
  const schema = {
    id: "cc",
    version: "1.0.0",
    title: "CC",
    submitAction: { type: "callback" },
    settings: { displayMode: "classic" },
    sections: [
      {
        id: "s",
        title: "S",
        questions: [
          {
            id: "country",
            type: "country_select",
            label: "Country",
            config: { type: "country_select", showFlags: false, ...config },
          },
        ],
      },
    ],
  } as unknown as FormEngineSchema;
  const engine = createEngine(schema, { telemetry: false });
  render(<FormRenderer engine={engine} />);
  return engine;
}

const trigger = () => screen.getByRole("combobox", { name: "Country" });
const open = () => fireEvent.click(trigger());
const search = () => screen.getByRole("combobox", { name: /search countries/i });
const listbox = () => screen.getByRole("listbox");
const options = () => within(listbox()).getAllByRole("option");
const type = (text: string) => fireEvent.change(search(), { target: { value: text } });
const key = (k: string) => fireEvent.keyDown(search(), { key: k });

describe("the country field", () => {
  it("is a combobox named by its label, closed at first", () => {
    draw();
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(trigger()).toHaveAttribute("aria-haspopup", "listbox");
  });

  it("opens to a search box that has focus, over the full list", () => {
    draw();
    open();
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(document.activeElement).toBe(search());
    expect(options().length).toBeGreaterThan(200);
  });

  it("filters as you type", () => {
    draw();
    open();
    type("germ");
    expect(options().map((o) => o.textContent)).toEqual(["Germany"]);
  });

  it("ranks names that start with the text first, then word starts, then the rest", () => {
    draw();
    open();
    type("uni");
    const names = options().map((o) => o.textContent ?? "");
    expect(names[0]).toMatch(/^United/);
    expect(names.indexOf("Tunisia")).toBeGreaterThan(names.indexOf("United States"));
  });

  it("names the active option for screen readers as the arrows move", () => {
    draw();
    open();
    type("united");
    key("ArrowDown");
    const active = search().getAttribute("aria-activedescendant");
    expect(active).toBeTruthy();
    expect(document.getElementById(active!)).toHaveTextContent(/^United/);
  });

  it("Enter picks the active option, stores its code and closes", () => {
    const engine = draw();
    open();
    type("germ");
    key("Enter");
    expect(engine.getState().values.country).toBe("DE");
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(trigger()).toHaveTextContent("Germany");
  });

  it("clicking an option picks it", () => {
    const engine = draw();
    open();
    type("fran");
    fireEvent.click(screen.getByRole("option", { name: "France" }));
    expect(engine.getState().values.country).toBe("FR");
  });

  it("Escape closes without changing the value, and focus returns to the field", async () => {
    const engine = draw();
    open();
    type("germ");
    key("Escape");
    expect(engine.getState().values.country).toBeUndefined();
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    // Radix returns focus to the trigger just after it closes.
    await waitFor(() => expect(document.activeElement).toBe(trigger()));
  });

  it("says so when nothing matches", () => {
    draw();
    open();
    type("zzzz");
    expect(within(listbox()).queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByText(/no country found/i)).toBeInTheDocument();
  });

  it("keeps priority countries first and leaves excluded ones out", () => {
    draw({ priorityCountries: ["GB", "US"], excludeCountries: ["FR"] });
    open();
    const names = options().map((o) => o.textContent);
    expect(names.slice(0, 2)).toEqual(["United Kingdom", "United States"]);
    expect(names).not.toContain("France");
  });
});
