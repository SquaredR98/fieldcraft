import { describe, it, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer } from "../../src";

// Found by acceptance agent T4 (2026-12-13): the error summary's heading was
// fixed English, so a translated form still said "Please fix 1 error".

const schema = (n: number) =>
  ({
    id: "es",
    version: "1.0.0",
    title: "ES",
    submitAction: { type: "callback" },
    settings: { displayMode: "classic" },
    sections: [
      {
        id: "s",
        title: "S",
        questions: Array.from({ length: n }, (_, i) => ({ id: `q${i}`, type: "short_text", label: `Q${i}`, required: true })),
      },
    ],
  }) as unknown as FormEngineSchema;

const fail = (n: number, messages = {}) => {
  render(<FormRenderer engine={createEngine(schema(n), { telemetry: false })} messages={messages} />);
  fireEvent.click(screen.getByRole("button", { name: /Submit|Absenden/ }));
};

describe("the error summary's heading", () => {
  it("reads as before in English, for one and for several", async () => {
    fail(1);
    expect(await screen.findByText("Please fix 1 error before submitting")).toBeInTheDocument();
  });

  it("several errors", async () => {
    fail(2);
    expect(await screen.findByText("Please fix 2 errors before submitting")).toBeInTheDocument();
  });

  it("is messages, with {count}", async () => {
    fail(2, {
      "nav.submit": "Absenden",
      "errors.headingOne": "Bitte 1 Fehler beheben",
      "errors.headingMany": "Bitte {count} Fehler beheben",
    });
    expect(await screen.findByText("Bitte 2 Fehler beheben")).toBeInTheDocument();
  });
});
