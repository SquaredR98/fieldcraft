import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { ADDRESS_FORMATS } from "@squaredr/fieldcraft/data";
import { FormRenderer } from "../../src";

// Address (owner, 2026-12-13): the country is the searchable picker; with the
// address formats passed in (Google libaddressinput data, CC BY 4.0, vendored
// in /data), the parts follow the country: its order, its names (ZIP code,
// PIN code, Prefecture), its regions as a list, its postcode format.
// Without the formats it keeps generic parts. Each part has a visible label.
// Layout (owner, 2026-12-13): street lines, then one row of postcode, city,
// state, country (4 across on desktop, 2 on tablet, 1 on phone); a valid
// postcode picks the state from the data and, with addressLookup, the city.

function draw(config: Record<string, unknown> = {}, props: object = {}, value?: Record<string, string>, locale?: string) {
  const schema = {
    id: "addr",
    version: "1.0.0",
    title: "Address",
    submitAction: { type: "callback" },
    settings: { displayMode: "classic", ...(locale && { locale }) },
    sections: [
      { id: "s", title: "S", questions: [{ id: "a", type: "address", label: "Home address", config: { type: "address", ...config } }] },
    ],
  } as unknown as FormEngineSchema;
  const engine = createEngine(schema, { telemetry: false, initialValues: value ? { a: value } : undefined });
  const view = render(<FormRenderer engine={engine} {...props} />);
  const group = () => within(screen.getByRole("group", { name: /Home address/ }));
  return { engine, group, ...view };
}

const withFormats = { data: { addressFormats: ADDRESS_FORMATS } };
const stored = (engine: ReturnType<typeof createEngine>) => engine.getState().values.a as Record<string, string>;

describe("the address field without formats", () => {
  it("keeps generic parts, each with a visible label", () => {
    const { group } = draw();
    for (const name of ["Street address", "City", "State / Province", "ZIP / Postal"]) {
      expect(group().getByLabelText(name)).toBeInTheDocument();
    }
    expect(group().getByRole("combobox", { name: "Country" })).toBeInTheDocument();
  });

  it("the country is the picker and stores the code", () => {
    const { engine, group } = draw();
    fireEvent.click(group().getByRole("combobox", { name: "Country" }));
    fireEvent.click(screen.getByRole("option", { name: /Canada/ }));
    expect(stored(engine).country).toBe("CA");
  });

  it("defaultCountry starts it", () => {
    const { group } = draw({ defaultCountry: "IN" });
    expect(group().getByRole("combobox", { name: "Country" })).toHaveTextContent("India");
  });
});

describe("the address field with formats", () => {
  it("United States: State from a list, ZIP code, stores the state's code", () => {
    const { engine, group } = draw({ defaultCountry: "US" }, withFormats);
    expect(group().getByLabelText("ZIP code")).toHaveAttribute("placeholder", "95014");
    fireEvent.click(group().getByRole("combobox", { name: "State" }));
    fireEvent.click(screen.getByRole("option", { name: "California" }));
    expect(stored(engine)).toMatchObject({ country: "US", state: "CA" });
  });

  it("India calls it PIN code; Canada, Province", () => {
    const india = draw({ defaultCountry: "IN" }, withFormats);
    expect(india.group().getByLabelText("PIN code")).toBeInTheDocument();
    india.unmount();
    const canada = draw({ defaultCountry: "CA" }, withFormats);
    expect(canada.group().getByRole("combobox", { name: "Province" })).toBeInTheDocument();
  });

  it("a country without states or postcodes shows only its own parts", () => {
    const { group } = draw({ defaultCountry: "GB" }, withFormats);
    expect(group().queryByRole("combobox", { name: /State|Province/ })).toBeNull();
    expect(group().getByLabelText("Post town")).toBeInTheDocument();
  });

  it("one row after the street: postcode first, then city, state, country", () => {
    const { container } = draw({ defaultCountry: "IN" }, withFormats);
    const row = container.querySelector("[data-slot='address-row']")!;
    const labels = [...row.querySelectorAll("label")].map((l) => l.textContent);
    expect(labels).toEqual(["PIN code", "City", "State", "Country"]);
  });

  it("a valid PIN picks the state, from the data alone", () => {
    const { engine, group } = draw({ defaultCountry: "IN" }, withFormats);
    fireEvent.change(group().getByLabelText("PIN code"), { target: { value: "110001" } });
    expect(stored(engine)).toMatchObject({ zip: "110001", state: "Delhi", country: "IN" });
  });

  it("an addressLookup fills the city from the postcode; a typed city is kept", async () => {
    const lookup = vi.fn(async ({ postcode }: { country: string; postcode: string }) =>
      postcode === "110001" ? { city: "New Delhi" } : null,
    );
    const { engine, group } = draw({ defaultCountry: "IN" }, { ...withFormats, addressLookup: lookup });
    fireEvent.change(group().getByLabelText("PIN code"), { target: { value: "1100" } });
    expect(lookup).not.toHaveBeenCalled();
    fireEvent.change(group().getByLabelText("PIN code"), { target: { value: "110001" } });
    expect(lookup).toHaveBeenCalledWith({ country: "IN", postcode: "110001" });
    await waitFor(() => expect(stored(engine).city).toBe("New Delhi"));

    fireEvent.change(group().getByLabelText("City"), { target: { value: "Delhi Cantonment" } });
    fireEvent.change(group().getByLabelText("PIN code"), { target: { value: "110010" } });
    await waitFor(() => expect(lookup).toHaveBeenCalledTimes(2));
    expect(stored(engine).city).toBe("Delhi Cantonment");
  });

  it("regions in Latin script unless the form is in the country's language", () => {
    const en = draw({ defaultCountry: "JP" }, withFormats);
    fireEvent.click(en.group().getByRole("combobox", { name: "Prefecture" }));
    expect(screen.getByRole("option", { name: "Hokkaido" })).toBeInTheDocument();
    en.unmount();
    const ja = draw({ defaultCountry: "JP" }, withFormats, undefined, "ja");
    fireEvent.click(ja.group().getByRole("combobox", { name: "Prefecture" }));
    expect(screen.getByRole("option", { name: "北海道" })).toBeInTheDocument();
  });

  it("changing the country relabels the parts and clears a state that does not belong", () => {
    const { engine, group } = draw({ defaultCountry: "US" }, withFormats, { country: "US", state: "CA", city: "LA" });
    fireEvent.click(group().getByRole("combobox", { name: "Country" }));
    fireEvent.click(screen.getByRole("option", { name: "India" }));
    expect(stored(engine)).toMatchObject({ country: "IN", city: "LA" });
    expect(stored(engine).state).toBeUndefined();
    expect(group().getByLabelText("PIN code")).toBeInTheDocument();
  });

  it("a postcode that does not fit the country's format says so, after leaving it", () => {
    const { group } = draw({ defaultCountry: "US" }, withFormats);
    const zip = group().getByLabelText("ZIP code");
    fireEvent.change(zip, { target: { value: "ABC" } });
    fireEvent.blur(zip);
    expect(screen.getByText("ZIP code: check the format, for example 95014")).toBeInTheDocument();
    expect(zip).toHaveAttribute("aria-invalid", "true");
    fireEvent.change(zip, { target: { value: "94103" } });
    expect(screen.queryByText(/check the format/)).toBeNull();
  });

  it("its words are messages", () => {
    const { group } = draw({ defaultCountry: "US" }, { ...withFormats, messages: { "address.label.zip": "Postleitzahl" } });
    expect(group().getByLabelText("Postleitzahl")).toBeInTheDocument();
  });
});
