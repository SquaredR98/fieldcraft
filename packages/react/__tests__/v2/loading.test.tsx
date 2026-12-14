import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, render, screen, waitFor } from "@testing-library/react";
import { compile, createFlowEngine, type ContentPack, type FormEngineSchema } from "@squaredr/fieldcraft";
import {
  FormRenderer,
  type FieldSkeletonSlotProps,
  type LayoutInput,
  type LoadingSlotProps,
} from "../../src";

// Loading, per layout (owner, 2026-12-13): while a step's text or a field's
// code loads, the real step is drawn as a skeleton (shimmer by default,
// after 150ms), so nothing jumps; when it arrives the step fades in. Slots
// and settings replace any of it.

const telemetry = false;

function schemaFor(displayMode: string): FormEngineSchema {
  return {
    id: "load",
    version: "1.0.0",
    title: "Load",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections: [
      {
        id: "about",
        title: "About you",
        description: "A few details.",
        questions: [
          { id: "name", type: "short_text", label: "Your name" },
          {
            id: "plan",
            type: "single_select",
            label: "Plan",
            options: [
              { value: "a", label: "A" },
              { value: "b", label: "B" },
              { value: "c", label: "C" },
            ],
          },
          { id: "bio", type: "long_text", label: "Bio" },
        ],
      },
      { id: "more", title: "More", questions: [{ id: "city", type: "short_text", label: "City" }] },
    ],
  } as unknown as FormEngineSchema;
}

function pick(pack: ContentPack, ids: string[]): ContentPack {
  return {
    ...pack,
    sections: Object.fromEntries(Object.entries(pack.sections ?? {}).filter(([id]) => ids.includes(id))),
    items: Object.fromEntries(Object.entries(pack.items ?? {}).filter(([id]) => ids.includes(id))),
  } as ContentPack;
}

function drawLoading(displayMode = "stepped", layout?: LayoutInput, slots?: object, fail = false) {
  const { flow, content } = compile(schemaFor(displayMode));
  let release: () => void = () => {};
  const loadContent = (ids: string[]) =>
    new Promise<ContentPack>((resolvePack, reject) => {
      release = () => (fail ? reject(new Error("offline")) : resolvePack(pick(content, ids)));
    });
  const engine = createFlowEngine({ flow }, { telemetry, loadContent, retry: { attempts: 0 } });
  const view = render(<FormRenderer engine={engine} layout={layout} slots={slots} />);
  const form = () => view.container.querySelector("form")!;
  const skeletons = () => [...view.container.querySelectorAll<HTMLElement>("[data-slot='field-skeleton']")];
  return { engine, form, skeletons, release: () => act(async () => release()), ...view };
}

describe("the skeleton", () => {
  it("is the real step, drawn as shapes: one per field, by type", () => {
    const { skeletons } = drawLoading();
    expect(skeletons().map((s) => s.dataset.fieldType)).toEqual(["short_text", "single_select", "long_text"]);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
  });

  it("draws one row per option of a choice", () => {
    const { skeletons } = drawLoading();
    expect(skeletons()[1].querySelectorAll("[data-slot='skeleton-option']")).toHaveLength(3);
  });

  it("keeps the layout: the section card in card, one question in focus, the panel in split", () => {
    const card = drawLoading("stepped", "card");
    expect(card.container.querySelector("section")).toContainElement(card.skeletons()[0]);
    card.unmount();

    const focus = drawLoading("conversational", "focus");
    expect(focus.skeletons()).toHaveLength(1);
    expect(focus.container.querySelector(".fc-mode-conversational")).toContainElement(focus.skeletons()[0]);
    focus.unmount();

    const split = drawLoading("stepped", "split");
    expect(split.container.querySelector("[data-slot='aside']")).not.toBeNull();
    expect(split.container.querySelector(".fc-split__main")).toContainElement(split.skeletons()[0]);
  });

  it("shimmers after 150ms by default; both are settings, and the name can be yours", () => {
    const shown = drawLoading();
    expect(shown.form()).toHaveAttribute("data-loading", "content");
    expect(shown.form()).toHaveAttribute("data-loading-animation", "shimmer");
    expect(shown.form().style.getPropertyValue("--fc-loading-delay")).toBe("150ms");
    shown.unmount();

    const mine = drawLoading("stepped", { loading: { animation: "glow", delay: "0ms" } } as LayoutInput);
    expect(mine.form()).toHaveAttribute("data-loading-animation", "glow");
    expect(mine.form().style.getPropertyValue("--fc-loading-delay")).toBe("0ms");
  });

  it("holds Back and Next until the step arrives, without moving them", async () => {
    const { release } = drawLoading();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    await release();
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
  });

  it("draws the split panel's missing titles as shapes", () => {
    const { container } = drawLoading("stepped", "split");
    const aside = container.querySelector("[data-slot='aside']")!;
    expect(aside.querySelectorAll(".fc-skeleton").length).toBeGreaterThanOrEqual(3);
  });

  it("gives way to the step, which fades in", async () => {
    const { release, container, form } = drawLoading();
    await release();
    expect(screen.getByLabelText(/^Your name/)).toBeInTheDocument();
    expect(form()).not.toHaveAttribute("data-loading");
    expect(container.querySelector(".fc-step")).toHaveAttribute("data-reveal");
  });

  it("once shown, the skeleton stays for its minimum time, then crossfades", async () => {
    const { release, container, form } = drawLoading("stepped", {
      loading: { delay: "0ms", minDuration: "300ms" },
    } as LayoutInput);
    await act(() => new Promise((done) => setTimeout(done, 20)));
    await release();
    // The content is here, but the skeleton has not had its minimum time.
    expect(form()).toHaveAttribute("data-loading", "content");
    expect(screen.queryByLabelText(/^Your name/)).toBeNull();
    await act(() => new Promise((done) => setTimeout(done, 350)));
    expect(form()).not.toHaveAttribute("data-loading");
    expect(screen.getByLabelText(/^Your name/)).toBeInTheDocument();
    expect(container.querySelector(".fc-step")).toHaveAttribute("data-reveal", "crossfade");
  });

  it("a load quicker than the delay never shows the skeleton: no copy, the step just fades in", async () => {
    const { release, container } = drawLoading();
    await release();
    expect(container.querySelector(".fc-step__ghost")).toBeNull();
    expect(container.querySelector(".fc-step")).toHaveAttribute("data-reveal", "fade");
  });

  it("crossfades a skeleton that was showing: the copy lies over the step and fades out, never blank", async () => {
    const { release, container } = drawLoading("stepped", {
      loading: { delay: "0ms", minDuration: "0ms" },
    } as LayoutInput);
    await act(() => new Promise((done) => setTimeout(done, 20)));
    await release();
    await act(() => new Promise((done) => setTimeout(done, 10)));
    expect(container.querySelector(".fc-step")).toHaveAttribute("data-reveal", "crossfade");
    const ghost = container.querySelector(".fc-step__ghost")!;
    expect(ghost).toHaveAttribute("aria-hidden", "true");
    expect(ghost.querySelectorAll("[data-slot='field-skeleton']")).toHaveLength(3);
    // Nothing doubled for assistive tech or tests: no labels, inputs or ids in the copy.
    expect(ghost.querySelector("label, input, textarea, [id]")).toBeNull();
    expect(ghost.textContent).not.toContain("Your name");
    // jsdom has no AnimationEvent, so React may listen under the prefixed name.
    act(() => {
      ghost.dispatchEvent(new Event("animationend", { bubbles: true }));
      ghost.dispatchEvent(new Event("webkitAnimationEnd", { bubbles: true }));
    });
    expect(container.querySelector(".fc-step__ghost")).toBeNull();
  });

  it("shows a failure with Retry", async () => {
    const { release } = drawLoading("stepped", undefined, undefined, true);
    await release();
    await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });
});

describe("escape hatches", () => {
  it("the Loading slot replaces it all, and knows the step's fields", async () => {
    const seen: LoadingSlotProps[] = [];
    function Mine(props: LoadingSlotProps) {
      seen.push(props);
      return <p data-testid="mine">{props.status}</p>;
    }
    const { skeletons } = drawLoading("stepped", undefined, { Loading: Mine });
    expect(skeletons()).toHaveLength(0);
    expect(screen.getByTestId("mine")).toHaveTextContent("loading");
    expect(seen.at(-1)).toMatchObject({ status: "loading", reason: "content" });
    expect(seen.at(-1)!.fields.map((f) => f.type)).toEqual(["short_text", "single_select", "long_text"]);
  });

  it("the FieldSkeleton slot replaces each field's shape", () => {
    function Shape({ field }: FieldSkeletonSlotProps) {
      return <div data-testid="shape">{field.type}</div>;
    }
    drawLoading("stepped", undefined, { FieldSkeleton: Shape });
    expect(screen.getAllByTestId("shape").map((s) => s.textContent)).toEqual([
      "short_text",
      "single_select",
      "long_text",
    ]);
  });
});

describe("the CSS", () => {
  const css = readFileSync(resolve(__dirname, "../../src/styles/formengine.css"), "utf8");
  const rules = css.slice(css.indexOf("Loading skeleton"));

  it("has shimmer and pulse, waits the delay, and respects reduced motion", () => {
    expect(rules).toContain('[data-loading-animation="shimmer"]');
    expect(rules).toContain('[data-loading-animation="pulse"]');
    expect(rules).toContain("var(--fc-loading-delay");
    expect(rules).toContain("prefers-reduced-motion: reduce");
  });

  it("reveals the step without leaving anything behind", () => {
    expect(rules).toContain(".fc-step[data-reveal]");
    expect(rules).toMatch(/\.fc-step__ghost \{[^}]*opacity: 0;/);
    expect(rules).not.toMatch(/animation[^;]*\b(both|forwards)\b/);
  });
});
