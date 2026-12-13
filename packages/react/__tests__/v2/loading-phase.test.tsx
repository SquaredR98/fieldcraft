import { describe, it, expect, vi, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useLoadingPhase } from "../../src/hooks/useLoadingPhase";

// The skeleton's timing: invisible for `delay`, then shown at least `min`.

afterEach(() => vi.useRealTimers());

function phase(active: boolean) {
  return renderHook(({ on }) => useLoadingPhase(on, on ? "fields" : null, 150, 400), {
    initialProps: { on: active },
  });
}

describe("useLoadingPhase", () => {
  it("a load inside the delay never shows the skeleton, and nothing comes back later", () => {
    vi.useFakeTimers();
    const { result, rerender } = phase(true);
    act(() => vi.advanceTimersByTime(100));
    rerender({ on: false });
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current).toEqual({ loading: false, shown: false, reason: null });
  });

  it("a longer load shows it after the delay and holds it for the minimum", () => {
    vi.useFakeTimers();
    const { result, rerender } = phase(true);
    act(() => vi.advanceTimersByTime(200));
    expect(result.current.shown).toBe(true);
    rerender({ on: false });
    expect(result.current).toMatchObject({ loading: true, reason: "fields" });
    act(() => vi.advanceTimersByTime(300));
    expect(result.current.loading).toBe(true);
    act(() => vi.advanceTimersByTime(100));
    expect(result.current).toEqual({ loading: false, shown: false, reason: null });
  });

  it("a load that outlasts the minimum ends as soon as it is done", () => {
    vi.useFakeTimers();
    const { result, rerender } = phase(true);
    act(() => vi.advanceTimersByTime(900));
    rerender({ on: false });
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.loading).toBe(false);
  });
});
