import { describe, it, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import * as engineRoot from "@squaredr/fieldcraft";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { COUNTRIES, TIMEZONES } from "@squaredr/fieldcraft/data";
import { FormRenderer, useReferenceData } from "../../src";
import { COUNTRY_CODES } from "../../src/utils/country-codes";

// The data move (owner, 2026-12-11/12): reference lists live at
// `@squaredr/fieldcraft/data`, not in the engine. A field that needs a list
// works without it, from what the browser knows; passing a pack in (`data`)
// makes it richer. "Installed" means imported and passed in.

function schema(question: Record<string, unknown>, locale?: string): FormEngineSchema {
  return {
    id: "data",
    version: "1.0.0",
    title: "Data",
    submitAction: { type: "callback" },
    settings: { displayMode: "classic", ...(locale && { locale }) },
    sections: [{ id: "s", title: "S", questions: [{ id: "q", label: "Field", ...question }] }],
  } as unknown as FormEngineSchema;
}

function draw(question: Record<string, unknown>, props: object = {}, locale?: string) {
  const engine = createEngine(schema(question, locale), { telemetry: false });
  const view = render(<FormRenderer engine={engine} {...props} />);
  return { engine, ...view };
}

const openCountries = () => fireEvent.click(screen.getByRole("combobox"));
const optionNames = () => screen.getAllByRole("option").map((o) => o.textContent?.trim());

describe("the data subpath", () => {
  it("the engine no longer carries the lists; /data does", () => {
    expect("COUNTRIES" in engineRoot).toBe(false);
    expect("TIMEZONES" in engineRoot).toBe(false);
    expect(COUNTRIES.find((c) => c.code === "GB")).toMatchObject({ name: "United Kingdom", phone: "+44" });
    expect(TIMEZONES.length).toBeGreaterThan(0);
  });

  it("the fields' own code list matches the pack's", () => {
    expect([...COUNTRY_CODES].sort()).toEqual(COUNTRIES.map((c) => c.code).sort());
  });
});

describe("country_select", () => {
  it("works without data: every country, named by the browser, stores the code", () => {
    const { engine } = draw({ type: "country_select" });
    openCountries();
    expect(screen.getAllByRole("option")).toHaveLength(COUNTRY_CODES.length);
    fireEvent.click(screen.getByRole("option", { name: /Germany/ }));
    expect(engine.getState().values.q).toBe("DE");
  });

  it("without data, names follow settings.locale", () => {
    draw({ type: "country_select" }, {}, "de");
    openCountries();
    expect(screen.getByRole("option", { name: /Deutschland/ })).toBeInTheDocument();
  });

  it("with the pack passed in, uses the pack's list", () => {
    const pack = [
      { code: "GB", name: "Britain (pack)", phone: "+44" },
      { code: "FR", name: "France (pack)", phone: "+33" },
    ];
    draw({ type: "country_select" }, { data: { countries: pack } });
    openCountries();
    const names = optionNames();
    expect(names).toHaveLength(2);
    expect(names.some((n) => n?.includes("Britain (pack)"))).toBe(true);
  });

  it("the schema's own options still win over both", () => {
    draw({ type: "country_select", options: [{ value: "IN", label: "India only" }] }, { data: { countries: COUNTRIES } });
    openCountries();
    expect(screen.getAllByRole("option")).toHaveLength(1);
  });
});

describe("phone", () => {
  it("without data or a dial code: a plain phone input, stored as typed", () => {
    const { engine } = draw({ type: "phone" });
    expect(screen.queryByRole("combobox")).toBeNull();
    fireEvent.change(screen.getByLabelText(/^Field/), { target: { value: "+44 7700 900123" } });
    expect(engine.getState().values.q).toBe("+44 7700 900123");
  });

  it("without data, a dial code in the schema gives the prefix", () => {
    const { engine, container } = draw({ type: "phone", config: { type: "phone", country: "GB", dialCode: "+44" } });
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(container.querySelector("[data-slot='input-prefix']") ?? container).toHaveTextContent("+44");
    fireEvent.change(screen.getByLabelText(/^Field/), { target: { value: "7700 900123" } });
    expect(engine.getState().values.q).toBe("+44 7700 900123");
  });

  it("with the pack: the country picker, and the dial code from the country", () => {
    const { engine } = draw({ type: "phone", config: { type: "phone", country: "GB" } }, { data: { countries: COUNTRIES } });
    expect(screen.getByRole("combobox", { name: /country code/i })).toHaveTextContent("+44");
    fireEvent.change(screen.getByLabelText(/^Field/), { target: { value: "7700 900123" } });
    expect(engine.getState().values.q).toBe("+44 7700 900123");
  });
});

describe("useReferenceData", () => {
  it("gives your own fields the data passed in", () => {
    let seen: unknown;
    function Mine() {
      seen = useReferenceData().countries?.length;
      return null;
    }
    draw({ type: "short_text" }, { data: { countries: COUNTRIES }, components: { short_text: Mine } });
    expect(seen).toBe(COUNTRIES.length);
  });
});
