import { describe, it, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { COUNTRIES } from "@squaredr/fieldcraft/data";
import { FormRenderer } from "../../src";

// Prefixes inside the field (owner, 2026-12-12). The stored value includes
// them: a URL field shows "https://" and stores "https://acme.com"; a phone
// field shows the country's flag and dial code and stores "+44 7700 900123".

function draw(question: Record<string, unknown>, initialValues: Record<string, unknown> = {}) {
  const schema = {
    id: "px",
    version: "1.0.0",
    title: "PX",
    submitAction: { type: "callback" },
    settings: { displayMode: "classic" },
    sections: [{ id: "s", title: "S", questions: [question] }],
  } as unknown as FormEngineSchema;
  const engine = createEngine(schema, { telemetry: false, initialValues });
  // The phone picker is the with-data tier (the data move): the pack is passed in.
  const { container } = render(<FormRenderer engine={engine} data={{ countries: COUNTRIES }} />);
  return { engine, container };
}

const site = (config?: Record<string, unknown>) => ({
  id: "site",
  type: "url",
  label: "Website",
  ...(config ? { config: { type: "url", ...config } } : {}),
});
const phone = (country?: string) => ({
  id: "tel",
  type: "phone",
  label: "Phone",
  ...(country ? { config: { type: "phone", country } } : {}),
});

const input = (name: string) => screen.getByLabelText(name) as HTMLInputElement;
const typeInto = (name: string, text: string) =>
  fireEvent.change(input(name), { target: { value: text } });
const prefixOf = (container: HTMLElement, id: string) => container.querySelector(`[id$="${id}-prefix"]`);

describe("url", () => {
  it("shows https:// inside the field and stores it with what was typed", () => {
    const { engine, container } = draw(site());
    expect(prefixOf(container, "site")).toHaveTextContent("https://");
    typeInto("Website", "acme.com");
    expect(engine.getState().values.site).toBe("https://acme.com");
    expect(input("Website").value).toBe("acme.com");
  });

  it("a pasted address with its own scheme is stored as it is, and the prefix shows that scheme", () => {
    const { engine, container } = draw(site());
    typeInto("Website", "http://old.example");
    expect(engine.getState().values.site).toBe("http://old.example");
    expect(prefixOf(container, "site")).toHaveTextContent("http://");
    expect(input("Website").value).toBe("old.example");
  });

  it("clearing stores an empty value, never a bare prefix", () => {
    const { engine } = draw(site(), { site: "https://acme.com" });
    typeInto("Website", "");
    expect(engine.getState().values.site ?? "").toBe("");
  });

  it("a stored address shows without its scheme in the input", () => {
    draw(site(), { site: "https://acme.com/about" });
    expect(input("Website").value).toBe("acme.com/about");
  });

  it("the prefix is announced with the field", () => {
    draw(site());
    expect(input("Website").getAttribute("aria-describedby")).toContain("site-prefix");
  });

  it("prefix: false keeps a plain field", () => {
    const { engine, container } = draw(site({ prefix: false }));
    expect(prefixOf(container, "site")).toBeNull();
    typeInto("Website", "acme.com");
    expect(engine.getState().values.site).toBe("acme.com");
  });

  it("a prefixed value passes the url rule", () => {
    const { engine } = draw({ ...site(), validation: [{ type: "url" }] });
    typeInto("Website", "acme.com");
    expect(engine.validate().errors.site).toBeUndefined();
  });
});

describe("phone", () => {
  // One phone field: the prefix is a country picker unless lockCountry is set.
  const country = () => screen.getByRole("combobox", { name: "Country code" });
  const pick = (name: string) => {
    fireEvent.click(country());
    fireEvent.change(screen.getByRole("combobox", { name: /search countries/i }), {
      target: { value: name },
    });
    fireEvent.keyDown(screen.getByRole("combobox", { name: /search countries/i }), {
      key: "Enter",
    });
  };

  it("shows the country's flag and dial code, and stores the dial code with the number", () => {
    const { engine, container } = draw(phone("GB"));
    const prefix = prefixOf(container, "tel")!;
    expect(prefix).toHaveTextContent("+44");
    expect(prefix.querySelector("[aria-hidden='true']")).not.toBeNull(); // the flag
    typeInto("Phone", "7700 900123");
    expect(engine.getState().values.tel).toBe("+44 7700 900123");
  });

  it("the prefix opens a country list; picking one re-prefixes the number", () => {
    const { engine } = draw(phone("GB"), { tel: "+44 7700 900123" });
    pick("France");
    expect(engine.getState().values.tel).toBe("+33 7700 900123");
    expect(country()).toHaveTextContent("+33");
  });

  it("lockCountry fixes the prefix: no picker", () => {
    const { container } = draw({
      ...phone("GB"),
      config: { type: "phone", country: "GB", lockCountry: true },
    });
    expect(screen.queryByRole("combobox", { name: "Country code" })).toBeNull();
    expect(prefixOf(container, "tel")).toHaveTextContent("+44");
  });

  it("a stored number shows without its dial code, and sets the country", () => {
    draw(phone(), { tel: "+44 7700 900123" });
    expect(input("Phone").value).toBe("7700 900123");
    expect(country()).toHaveTextContent("+44");
  });

  it("a number typed with its own + code is stored as typed", () => {
    const { engine } = draw(phone("GB"));
    typeInto("Phone", "+1 555 123 4567");
    expect(engine.getState().values.tel).toBe("+1 555 123 4567");
  });

  it("clearing stores an empty value", () => {
    const { engine } = draw(phone("GB"), { tel: "+44 7700 900123" });
    typeInto("Phone", "");
    expect(engine.getState().values.tel ?? "").toBe("");
  });

  it("without a country, the number is stored as typed until one is picked", () => {
    const { engine } = draw(phone());
    typeInto("Phone", "555 123 4567");
    expect(engine.getState().values.tel).toBe("555 123 4567");
    pick("United States");
    expect(engine.getState().values.tel).toBe("+1 555 123 4567");
  });

  it("phone_international is the same field: defaultCountry starts it", () => {
    const { engine } = draw({
      id: "tel",
      type: "phone_international",
      label: "Phone",
      config: { type: "phone_international", defaultCountry: "GB" },
    });
    expect(country()).toHaveTextContent("+44");
    typeInto("Phone", "7700 900123");
    expect(engine.getState().values.tel).toBe("+44 7700 900123");
  });

  it("reads a 1.x phone_international value ({ countryCode, number })", () => {
    draw(phone(), { tel: { countryCode: "GB", number: "7700 900123" } });
    expect(input("Phone").value).toBe("7700 900123");
    expect(country()).toHaveTextContent("+44");
  });
});
