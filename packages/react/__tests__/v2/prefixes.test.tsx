import { describe, it, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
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
  const { container } = render(<FormRenderer engine={engine} />);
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
const typeInto = (name: string, text: string) => fireEvent.change(input(name), { target: { value: text } });
const prefixOf = (container: HTMLElement, id: string) =>
  container.querySelector(`#${id}-prefix`);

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
  it("shows the country's flag and dial code, and stores the dial code with the number", () => {
    const { engine, container } = draw(phone("GB"));
    const prefix = prefixOf(container, "tel")!;
    expect(prefix).toHaveTextContent("+44");
    expect(prefix.querySelector("[aria-hidden='true']")).not.toBeNull(); // the flag
    typeInto("Phone", "7700 900123");
    expect(engine.getState().values.tel).toBe("+44 7700 900123");
  });

  it("a stored number shows without its dial code in the input", () => {
    draw(phone("GB"), { tel: "+44 7700 900123" });
    expect(input("Phone").value).toBe("7700 900123");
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

  it("without a country, the field is plain, as before", () => {
    const { engine, container } = draw(phone());
    expect(prefixOf(container, "tel")).toBeNull();
    typeInto("Phone", "555 123 4567");
    expect(engine.getState().values.tel).toBe("555 123 4567");
  });
});
