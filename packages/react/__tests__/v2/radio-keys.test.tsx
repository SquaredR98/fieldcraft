import { describe, it, expect } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer } from "../../src";

// The fields that build their own radio group (NPS, opinion scale, yes/no as
// radios) follow the ARIA radio group pattern: one Tab stop (the chosen
// option, else the first), arrows move and choose (wrapping), Home / End.

const fields = {
  nps: { type: "nps", label: "Recommend" },
  opinion_scale: { type: "opinion_scale", label: "Opinion", config: { type: "opinion_scale", min: 1, max: 5 } },
  boolean: { type: "boolean", label: "Agree", config: { type: "boolean", style: "radio" } },
} as const;

function draw(key: keyof typeof fields) {
  const schema = {
    id: "rk",
    version: "1.0.0",
    title: "Radio keys",
    submitAction: { type: "callback" },
    settings: { displayMode: "classic" },
    sections: [{ id: "s", title: "S", questions: [{ id: "q", ...fields[key] }] }],
  } as unknown as FormEngineSchema;
  const engine = createEngine(schema, { telemetry: false });
  render(<FormRenderer engine={engine} />);
  const group = screen.getByRole("radiogroup", { name: new RegExp(fields[key].label) });
  const radios = within(group).getAllByRole("radio");
  return { engine, group, radios };
}

describe.each(Object.keys(fields) as (keyof typeof fields)[])("%s radio group", (key) => {
  it("is one Tab stop: the first option until one is chosen", () => {
    const { radios } = draw(key);
    expect(radios.map((r) => r.tabIndex)).toEqual(radios.map((_, i) => (i === 0 ? 0 : -1)));
  });

  it("arrows move and choose, wrapping; the chosen option is the Tab stop", () => {
    const { radios } = draw(key);
    radios[0].focus();
    fireEvent.keyDown(radios[0], { key: "ArrowRight" });
    expect(radios[1]).toHaveFocus();
    expect(radios[1]).toHaveAttribute("aria-checked", "true");
    expect(radios[1].tabIndex).toBe(0);
    expect(radios[0].tabIndex).toBe(-1);
    fireEvent.keyDown(radios[1], { key: "ArrowLeft" });
    fireEvent.keyDown(radios[0], { key: "ArrowUp" });
    const last = radios[radios.length - 1];
    expect(last).toHaveFocus();
    expect(last).toHaveAttribute("aria-checked", "true");
  });

  it("Home and End go to the first and last", () => {
    const { radios } = draw(key);
    radios[0].focus();
    fireEvent.keyDown(radios[0], { key: "End" });
    expect(radios[radios.length - 1]).toHaveFocus();
    fireEvent.keyDown(radios[radios.length - 1], { key: "Home" });
    expect(radios[0]).toHaveFocus();
    expect(radios[0]).toHaveAttribute("aria-checked", "true");
  });
});
