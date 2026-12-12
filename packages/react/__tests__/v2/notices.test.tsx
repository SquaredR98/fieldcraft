import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer } from "../../src";

// Rules with severity "warning" / "info" (owner, 2026-12-12): shown under the
// field once touched, never blocking Submit.

function draw(severity: "warning" | "info", initialValues: Record<string, unknown> = {}) {
  const schema = {
    id: "n",
    version: "1.0.0",
    title: "N",
    submitAction: { type: "callback" },
    settings: { displayMode: "classic" },
    sections: [
      {
        id: "s",
        title: "S",
        questions: [
          {
            id: "bio",
            type: "short_text",
            label: "Bio",
            validation: [{ type: "maxLength", value: 3, message: "That is long", severity }],
          },
        ],
      },
    ],
  } as unknown as FormEngineSchema;
  const onSubmit = vi.fn();
  const engine = createEngine(schema, { telemetry: false, onSubmit, initialValues });
  render(<FormRenderer engine={engine} />);
  return { onSubmit };
}

const input = () => screen.getByLabelText(/^Bio/);

describe("notices", () => {
  it("are hidden on a field nobody has touched", () => {
    draw("warning", { bio: "abcdef" });
    expect(screen.queryByText("That is long")).toBeNull();
  });

  it.each(["warning", "info"] as const)("%s: shown under the field once touched", (severity) => {
    draw(severity);
    fireEvent.change(input(), { target: { value: "abcdef" } });
    fireEvent.blur(input());
    const notice = screen.getByText("That is long");
    expect(notice).toHaveAttribute("data-severity", severity);
    expect(notice.closest("[data-field-id]")).toHaveAttribute("data-field-id", "bio");
  });

  it("never block Submit", async () => {
    const { onSubmit } = draw("warning");
    fireEvent.change(input(), { target: { value: "abcdef" } });
    fireEvent.click(screen.getByRole("button", { name: /submit/i }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
  });
});
