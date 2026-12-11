import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act, fireEvent } from "@testing-library/react";
import type { Scenario } from "@squaredr/fieldcraft-scenarios";
import { PresentView } from "./PresentView";
import { TYPE_MS } from "./useAutoplay";
import type { PresentSettings } from "./settings";

const scenario: Scenario = {
  id: "auto",
  title: "Auto",
  schema: {
    id: "lab-auto",
    version: "1.0.0",
    title: "Auto",
    submitAction: { type: "callback" },
    settings: { displayMode: "conversational" },
    sections: [
      {
        id: "s",
        title: "S",
        questions: [
          { id: "name", type: "short_text", label: "Your name" },
          { id: "city", type: "short_text", label: "Your city" },
        ],
      },
    ],
  },
  steps: [
    { do: "setValue", field: "name", value: "Ada" },
    { do: "nextQuestion" },
    { do: "setValue", field: "city", value: "Leeds" },
  ],
};

const PACE = 1000;
const settings = (autoplay: boolean): PresentSettings => ({ format: "16x9", pace: PACE, autoplay });
const counter = () => screen.getByText(/^Step \d+ \/ 3$/).textContent;
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

/** Time for one setValue step: the pause, then one tick per character. */
const typed = (value: string) => PACE + TYPE_MS * value.length + 1;

beforeEach(() => {
  vi.useFakeTimers();
  window.history.replaceState(null, "", "/?present=1&scenario=auto");
});

afterEach(() => {
  vi.useRealTimers();
});

describe("autoplay", () => {
  it("does nothing until asked to play", () => {
    render(<PresentView settings={settings(false)} scenarios={[scenario]} />);
    advance(10_000);

    expect(counter()).toBe("Step 0 / 3");
  });

  it("types a value character by character before the step lands", () => {
    render(<PresentView settings={settings(true)} scenarios={[scenario]} />);
    advance(PACE + TYPE_MS * 2);

    expect(screen.getByLabelText(/Your name/)).toHaveValue("Ad");
    expect(counter()).toBe("Step 0 / 3");

    advance(TYPE_MS * 2);
    expect(screen.getByLabelText(/Your name/)).toHaveValue("Ada");
    expect(counter()).toBe("Step 1 / 3");
  });

  it("plays every step at the set pace and stops at the end", () => {
    render(<PresentView settings={settings(true)} scenarios={[scenario]} />);
    advance(typed("Ada"));
    advance(PACE + 1);
    expect(counter()).toBe("Step 2 / 3");

    advance(typed("Leeds"));
    expect(counter()).toBe("Step 3 / 3");

    advance(10_000);
    expect(counter()).toBe("Step 3 / 3");
  });
});

describe("keyboard", () => {
  it("Space starts and pauses playback", () => {
    render(<PresentView settings={settings(false)} scenarios={[scenario]} />);

    fireEvent.keyDown(window, { key: " " });
    advance(typed("Ada"));
    expect(counter()).toBe("Step 1 / 3");

    fireEvent.keyDown(window, { key: " " });
    advance(10_000);
    expect(counter()).toBe("Step 1 / 3");
  });

  it("the right arrow applies one step at once", () => {
    render(<PresentView settings={settings(false)} scenarios={[scenario]} />);

    fireEvent.keyDown(window, { key: "ArrowRight" });

    expect(counter()).toBe("Step 1 / 3");
    expect(screen.getByLabelText(/Your name/)).toHaveValue("Ada");
  });

  it("R resets to the start on a fresh engine", () => {
    render(<PresentView settings={settings(false)} scenarios={[scenario]} />);
    fireEvent.keyDown(window, { key: "ArrowRight" });

    fireEvent.keyDown(window, { key: "r" });

    expect(counter()).toBe("Step 0 / 3");
    expect(screen.getByLabelText(/Your name/)).toHaveValue("");
  });
});
