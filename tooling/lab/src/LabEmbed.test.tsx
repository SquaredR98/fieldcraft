import { describe, it, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { fireEvent, render, screen } from "@testing-library/react";
import type { Scenario } from "@squaredr/fieldcraft-scenarios";
import { LabView } from "./LabView";

// The Lab is a component, so a page such as the website can embed it later.
// Embedded, it must not touch the page: no URL or history writes, no styles
// outside its own root, no ids that collide with a second Lab.

function scenario(id: string): Scenario {
  return {
    id,
    title: `Title ${id}`,
    schema: {
      id: `schema-${id}`,
      version: "1.0.0",
      title: id,
      submitAction: { type: "callback" },
      settings: { displayMode: "conversational" },
      sections: [{ id: "s", title: "S", questions: [{ id: "q", type: "short_text", label: id }] }],
    },
    steps: [{ do: "nextQuestion" }],
  } as Scenario;
}

const fixtures = [scenario("alpha"), scenario("beta")];

afterEach(() => {
  vi.restoreAllMocks();
});

describe("embedded", () => {
  it("ignores the page's URL and never writes to its history", () => {
    window.history.replaceState(null, "", "/?scenario=beta&step=1");
    const push = vi.spyOn(window.history, "pushState");
    const replace = vi.spyOn(window.history, "replaceState");

    render(<LabView scenarios={fixtures} syncUrl={false} />);
    expect(screen.getByRole("button", { name: "Title alpha" })).toHaveAttribute(
      "aria-current",
      "true",
    );

    fireEvent.click(screen.getByRole("button", { name: "Title beta" }));
    fireEvent.click(screen.getByRole("button", { name: "Next step" }));

    expect(screen.getByRole("button", { name: "Title beta" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(push).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
    expect(screen.queryByRole("link", { name: "Present" })).not.toBeInTheDocument();
  });

  it("takes the colour scheme from its host when given one", () => {
    const { container } = render(<LabView scenarios={fixtures} syncUrl={false} scheme="dark" />);

    expect(container.firstElementChild).toHaveAttribute("data-scheme", "dark");
  });

  // The form inside is the 1.x renderer, which uses each question's id as its
  // element id; that is the React phase's to fix. The Lab's own ids must be unique.
  it("two Labs on one page share no element ids of their own", () => {
    const failing = {
      ...scenario("broken"),
      steps: [{ do: "nextQuestion", expect: { returns: true } }],
    } as Scenario;
    const { container } = render(
      <>
        <LabView scenarios={[failing]} syncUrl={false} />
        <LabView scenarios={[failing]} syncUrl={false} />
      </>,
    );

    const ids = [...container.querySelectorAll("[id]")]
      .filter((el) => !el.closest(".fc-lab-stage__frame"))
      .map((el) => el.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

/** Split a selector list at commas, but not those inside :where(...) or :has(...). */
function splitTopLevel(list: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const ch of list) {
    if (ch === "(") {
      depth += 1;
    } else if (ch === ")") {
      depth -= 1;
    }
    if (ch === "," && depth === 0) {
      parts.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  return [...parts, current];
}

describe("styles stay inside the Lab", () => {
  const css = (file: string) => readFileSync(new URL(file, import.meta.url), "utf8");

  it.each(["./lab.css", "./layouts/layouts.css"])(
    "every rule in %s is scoped to .fc-lab",
    (file) => {
      // Comments and @-rule preludes (`@media (...) {`) are not selectors.
      const rules = css(file)
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/@[^{;]+\{/g, "");
      const selectors = [...rules.matchAll(/([^{}]+)\{/g)]
        .map((m) => m[1].trim())
        .filter((s) => s && !/^(from|to|\d+%)$/.test(s));
      const unscoped = selectors
        .flatMap(splitTopLevel)
        .map((s) => s.trim())
        .filter((s) => !s.startsWith(".fc-lab"));

      expect(unscoped).toEqual([]);
    },
  );
});
