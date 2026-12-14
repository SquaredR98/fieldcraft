import { describe, it, expect } from "vitest";
import type { ReactElement } from "react";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { render, screen } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { defaultMessages, useMessages } from "../../src/messages";
import {
  FormRenderer,
  type FieldProps,
  type Messages,
  type MessagesInput,
} from "../../src";

// Control pass C1 (owner, 2026-12-12): every string the renderer shows comes
// from `messages`. A developer passes some keys, or a function that plugs in
// their own translation library; anything left out falls back to English.

function draw(
  props: {
    messages?: MessagesInput;
    nextLabel?: string;
    layout?: "card" | "app-shell" | "focus";
    displayMode?: "stepped" | "conversational";
    components?: Record<string, (p: FieldProps) => ReactElement>;
  } = {},
) {
  const schema = {
    id: "m",
    version: "1.0.0",
    title: "Form",
    submitAction: { type: "callback" },
    settings: { displayMode: props.displayMode ?? "stepped" },
    sections: [
      {
        id: "a",
        title: "First",
        questions: [
          { id: "name", type: "short_text", label: "Name" },
          { id: "city", type: "dropdown", label: "City", options: [{ value: "x", label: "X" }] },
          { id: "pick", type: "dropdown", label: "Pick", placeholder: "Choose one", options: [{ value: "y", label: "Y" }] },
        ],
      },
      { id: "b", title: "Second", questions: [{ id: "note", type: "short_text", label: "Note" }] },
    ],
  } as unknown as FormEngineSchema;
  const engine = createEngine(schema, { telemetry: false });
  return render(
    <FormRenderer
      engine={engine}
      layout={props.layout}
      messages={props.messages}
      nextLabel={props.nextLabel}
      components={props.components as never}
    />,
  );
}

describe("messages", () => {
  it("default to English", () => {
    draw();
    expect(screen.getByRole("button", { name: "Next" })).toBeInTheDocument();
  });

  it("take a partial object; the rest stay default", () => {
    draw({ messages: { "nav.next": "Weiter" } });
    expect(screen.getByRole("button", { name: "Weiter" })).toBeInTheDocument();
    expect(screen.getByText("Select...")).toBeInTheDocument();
  });

  it("fill placeholders", () => {
    const { container } = draw({ layout: "app-shell", messages: { "progress.stepOf": "Schritt {current} von {total}" } });
    expect(container.querySelector("[data-slot='form-header']")).toHaveTextContent("Schritt 1 von 2");
  });

  it("accept a function for one message", () => {
    const { container } = draw({
      layout: "focus",
      displayMode: "conversational",
      messages: { "progress.partOf": ({ current, total }) => `${current}/${total}` },
    });
    expect(container.querySelector("[data-slot='form-header']")).toHaveTextContent("1/2");
  });

  it("accept a function for all of them, falling back where it returns nothing", () => {
    const seen: string[] = [];
    draw({
      messages: (key, vars) => {
        seen.push(key);
        return key === "nav.next" ? `Suivant (${Object.keys(vars ?? {}).length})` : undefined;
      },
    });
    expect(screen.getByRole("button", { name: "Suivant (0)" })).toBeInTheDocument();
    expect(screen.getByText("Select...")).toBeInTheDocument();
    expect(seen).toContain("choice.select");
  });

  it("lose to the renderer's own props and to the schema's text", () => {
    draw({ nextLabel: "Onward", messages: { "nav.next": "Weiter", "choice.select": "Wählen" } });
    expect(screen.getByRole("button", { name: "Onward" })).toBeInTheDocument();
    expect(screen.getByText("Choose one")).toBeInTheDocument();
    expect(screen.getByText("Wählen")).toBeInTheDocument();
  });

  it("reach a developer's own field through useMessages", () => {
    function Custom({ field }: FieldProps) {
      const t = useMessages();
      return <p>{t("choice.selectedCount", { count: 3 })} for {field.label}</p>;
    }
    draw({ messages: { "choice.selectedCount": "{count} gewählt" }, components: { short_text: Custom } });
    expect(screen.getByText("3 gewählt for Name")).toBeInTheDocument();
  });

  it("type their keys, so a typo fails to compile", () => {
    // @ts-expect-error not a message key
    const wrong: Partial<Messages> = { "nav.nxet": "x" };
    expect(wrong).toBeTruthy();
  });
});

describe("no built-in English outside the defaults", () => {
  const src = resolve(__dirname, "../../src");
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) return name === "ui" || name === "messages" ? [] : files(path);
      return path.endsWith(".tsx") || path.endsWith(".ts") ? [path] : [];
    });
  const sources = files(src).map((path) => ({ path, text: readFileSync(path, "utf8") }));
  // Only the fixed part of each message: a placeholder splits it.
  const literals = Object.entries(defaultMessages)
    .filter(([, value]) => typeof value === "string")
    .flatMap(([key, value]) => (value as string).split(/\{\w+\}/).map((part) => [key, part.trim()] as const))
    .filter(([, part]) => part.length >= 6);

  it.each(literals)("%s: %j is not hard-coded in a component", (_, part) => {
    const offenders = sources.filter(
      (s) =>
        s.text.includes(`"${part}"`) ||
        s.text.includes(`>${part}<`) ||
        s.text.split(/\r?\n/).some((line) => line.trim() === part),
    );
    expect(offenders.map((o) => o.path)).toEqual([]);
  });
});
