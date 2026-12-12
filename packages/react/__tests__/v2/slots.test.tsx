import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import {
  FormRenderer,
  type ChoiceKeySlotProps,
  type HeaderSlotProps,
  type LayoutInput,
  type NavigationSlotProps,
  type NoticeSlotProps,
  type Slots,
} from "../../src";

// Control pass C5 (owner, 2026-12-12): every piece of UI the renderer draws
// around the fields can be replaced, and the replacement gets the same state
// and actions as ours.

function draw(
  displayMode: "stepped" | "conversational" | "classic",
  slots: Partial<Slots>,
  layout?: LayoutInput,
) {
  const schema = {
    id: "slots",
    version: "1.0.0",
    title: "Checkout",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections: [
      {
        id: "a",
        title: "About you",
        questions: [
          {
            id: "bio",
            type: "short_text",
            label: "Bio",
            validation: [{ type: "maxLength", value: 3, message: "Long", severity: "warning" }],
          },
        ],
      },
      {
        id: "b",
        title: "Delivery",
        questions: [
          {
            id: "speed",
            type: "single_select",
            label: "Speed",
            options: [
              { value: "std", label: "Standard" },
              { value: "exp", label: "Express" },
            ],
          },
        ],
      },
    ],
  } as unknown as FormEngineSchema;
  const onSubmit = vi.fn();
  const engine = createEngine(schema, { telemetry: false, onSubmit });
  const view = render(<FormRenderer engine={engine} slots={slots} layout={layout} autoAdvance={false} />);
  return { engine, onSubmit, ...view };
}

function MyHeader({ title, progress, chapters, navigation, kind }: HeaderSlotProps) {
  return (
    <div data-testid="my-header">
      {kind}: {title} {progress?.current}/{progress?.total} {chapters.title}
      <button type="button" onClick={navigation.back} disabled={!navigation.canGoBack}>
        Mine back
      </button>
    </div>
  );
}

function MyNavigation({ navigation, labels, className }: NavigationSlotProps) {
  return (
    <div data-testid="my-nav" className={className}>
      <button type="button" onClick={navigation.back} disabled={!navigation.canGoBack}>
        {labels.back}!
      </button>
      <button type="submit">{navigation.isLast ? labels.submit : labels.next}!</button>
    </div>
  );
}

describe("slots", () => {
  it("Header replaces the pinned header, with its state", () => {
    const { container } = draw("stepped", { Header: MyHeader }, "app-shell");
    expect(container.querySelector("[data-slot='form-header']")).toBeNull();
    expect(screen.getByTestId("my-header")).toHaveTextContent("pinned: Checkout 1/2 About you");
  });

  it("Header replaces the chapter header, and can go back", () => {
    const { engine } = draw("conversational", { Header: MyHeader }, "focus");
    expect(screen.getByTestId("my-header")).toHaveTextContent("chapters:");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Mine back" }));
    expect(engine.getState().currentQuestionId).toBe("bio");
  });

  it.each(["stepped", "conversational"] as const)("Navigation replaces the buttons in %s mode", (mode) => {
    const { engine } = draw(mode, { Navigation: MyNavigation });
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Next!" }));
    expect(engine.getState().currentSectionId).toBe("b");
    fireEvent.click(screen.getByRole("button", { name: "Back!" }));
    expect(engine.getState().currentSectionId).toBe("a");
  });

  it("Navigation submits through the form on the last step", async () => {
    const { onSubmit } = draw("classic", { Navigation: MyNavigation });
    fireEvent.click(screen.getByRole("button", { name: "Submit!" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
  });

  it("Navigation gets the sticky class when the layout pins the bar", () => {
    draw("stepped", { Navigation: MyNavigation }, "app-shell");
    expect(screen.getByTestId("my-nav")).toHaveClass("fc-nav--sticky");
  });

  it("ChoiceKey replaces the key badge", () => {
    function Key({ label, selected }: ChoiceKeySlotProps) {
      return <kbd data-testid="key">{selected ? `[${label}]` : label}</kbd>;
    }
    draw("conversational", { ChoiceKey: Key }, "focus");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("radio", { name: /Express/ }));
    expect(screen.getAllByTestId("key").map((k) => k.textContent)).toEqual(["A", "[B]"]);
  });

  it("Notice replaces the notes under a field", () => {
    function Notice({ notices, fieldId }: NoticeSlotProps) {
      return <p data-testid="notice">{fieldId}: {notices.map((n) => `${n.severity} ${n.message}`).join()}</p>;
    }
    draw("classic", { Notice });
    const bio = screen.getByLabelText(/^Bio/);
    fireEvent.change(bio, { target: { value: "abcdef" } });
    fireEvent.blur(bio);
    expect(screen.getByTestId("notice")).toHaveTextContent("bio: warning Long");
  });
});
