import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { FormEngineSchema } from "@squaredr/fieldcraft-core";
import { FormEngineRenderer } from "../src/components/FormEngineRenderer";

// 1.15.0: rules with severity "warning" / "info" are shown under the field
// once touched and never block Submit.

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
  render(<FormEngineRenderer schema={schema} onSubmit={onSubmit} initialValues={initialValues} />);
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
    expect(screen.getByText("That is long")).toHaveAttribute("data-severity", severity);
  });

  it("never block Submit", async () => {
    const { onSubmit } = draw("warning");
    fireEvent.change(input(), { target: { value: "abcdef" } });
    fireEvent.click(screen.getByRole("button", { name: /submit/i }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
  });
});
