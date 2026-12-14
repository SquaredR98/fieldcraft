import { describe, it, expect, vi, afterEach } from "vitest";

// A library prints nothing when it is imported. 1.x logged a styled banner on
// every development import (with a field count that had gone stale); 2.0 does
// not. The engine's telemetry notice is separate: it is a disclosure, shown
// once on a developer's machine when telemetry would run, never on import.

afterEach(() => {
  vi.restoreAllMocks();
});

describe("importing @squaredr/fieldcraft/react", () => {
  it("prints nothing to the console", async () => {
    vi.resetModules();
    const calls = (["log", "info", "warn", "error", "debug"] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => {}),
    );

    await import("../../src");

    expect(calls.flatMap((spy) => spy.mock.calls)).toEqual([]);
    // A cold import of the whole package: about 3.5 s alone, more under load.
  }, 20_000);
});
