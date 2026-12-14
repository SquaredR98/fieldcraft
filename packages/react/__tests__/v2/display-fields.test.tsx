import { describe, it, expect, vi } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";
import type { FormEngineSchema } from "@squaredr/fieldcraft";
import { FormEngineRenderer } from "../../src/components/FormEngineRenderer";
import { themeToCssVars } from "../../src/theme/theme-to-css-vars";

// REACT-15: display fields and messages follow the theme like everything else.

function form(questions: unknown[]): FormEngineSchema {
  return {
    id: "display",
    version: "1.0.0",
    title: "Display",
    submitAction: { type: "callback" },
    settings: { displayMode: "classic", showProgress: false },
    sections: [{ id: "s1", title: "S", questions }],
  } as unknown as FormEngineSchema;
}

/** A Tailwind palette colour (bg-yellow-50 and the like): fixed, so blind to the theme. */
const FIXED_COLOUR = /\b(bg|border|text)-(yellow|green|red|blue|amber|emerald|orange|lime)-\d+/;

describe("info_block follows the theme", () => {
  it.each(["info", "warning", "error", "success"])("the %s variant uses theme colours only", (variant) => {
    render(
      <FormEngineRenderer
        schema={form([
          {
            id: "note",
            type: "info_block",
            label: "Heads up",
            config: { type: "info_block", content: "Read this", variant },
          },
        ])}
        onSubmit={vi.fn()}
      />,
    );
    const block = screen.getByText("Read this").closest("[data-slot=alert]")!;

    expect(block.className).not.toMatch(FIXED_COLOUR);
  });

  it("theme.colors.warning and .success reach the variables the blocks read", () => {
    const vars = themeToCssVars({ colors: { warning: "#b45309", success: "#15803d" } }) as Record<string, string>;

    expect(vars["--warning"]).toBe("#b45309");
    expect(vars["--success"]).toBe("#15803d");
  });

  it("the stylesheet gives both a default and makes them Tailwind colours", () => {
    const css = ["src/styles/formengine.css", "src/styles/tokens.css"]
      .map((file) => readFileSync(resolve(process.cwd(), file), "utf8"))
      .join("\n");

    for (const name of ["warning", "success"]) {
      expect(css).toMatch(new RegExp(`@property --${name}\\s*\\{[^}]*initial-value:\\s*[^;]+;`));
      expect(css).toContain(`--color-${name}: var(--${name})`);
    }
  });
});

describe("no component uses a fixed palette colour", () => {
  it("every colour class in src/components comes from the theme", () => {
    const root = resolve(process.cwd(), "src/components");
    const offenders = readdirSync(root, { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".tsx"))
      .flatMap((file) =>
        readFileSync(join(root, file), "utf8")
          .split("\n")
          .map((line, i) => ({ where: `${file}:${i + 1}`, match: FIXED_COLOUR.exec(line)?.[0] }))
          .filter((hit) => hit.match),
      );

    expect(offenders).toEqual([]);
  });
});

describe("a field shows every error it has", () => {
  it("lists each failing rule, not only the first", () => {
    const { container } = render(
      <FormEngineRenderer
        schema={form([
          {
            id: "code",
            type: "short_text",
            label: "Code",
            validation: [
              { type: "minLength", value: 5, message: "At least 5 characters" },
              { type: "pattern", regex: "^[0-9]+$", message: "Digits only" },
            ],
          },
        ])}
        onSubmit={vi.fn()}
      />,
    );
    const input = screen.getByLabelText("Code");
    fireEvent.change(input, { target: { value: "ab" } });
    fireEvent.blur(input);

    const message = container.querySelector('[id$="code-error"]');
    expect(message?.textContent).toContain("At least 5 characters");
    expect(message?.textContent).toContain("Digits only");
  });
});
