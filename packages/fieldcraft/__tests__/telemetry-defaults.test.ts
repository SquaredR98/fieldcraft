import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  isTelemetryEnabled,
  __resetTelemetryNotice,
} from "../src/engine/telemetry";

/**
 * Telemetry is on by default, and must never run from a respondent's browser.
 *
 * `createEngine()` runs on every render. A browser-enabled default would send
 * one event per visitor per page load — the rate limit is in-memory and resets
 * with the page — which is respondent traffic rather than developer usage, and
 * would make the consumer a controller for data they never disclosed.
 */

const ORIGINAL_ENV = process.env.FIELDCRAFT_TELEMETRY_ENABLED;

beforeEach(() => {
  __resetTelemetryNotice();
  delete process.env.FIELDCRAFT_TELEMETRY_ENABLED;
});

afterEach(() => {
  vi.unstubAllGlobals();
  if (ORIGINAL_ENV === undefined) {
    delete process.env.FIELDCRAFT_TELEMETRY_ENABLED;
  } else {
    process.env.FIELDCRAFT_TELEMETRY_ENABLED = ORIGINAL_ENV;
  }
});

/** vitest runs under node, so this is the default runtime here. */
describe("telemetry defaults — node", () => {
  it("is on with no configuration", () => {
    expect(isTelemetryEnabled()).toBe(true);
  });

  it("stays off when the option says false", () => {
    expect(isTelemetryEnabled(false)).toBe(false);
  });

  it("stays off when the env var says false", () => {
    process.env.FIELDCRAFT_TELEMETRY_ENABLED = "false";
    expect(isTelemetryEnabled()).toBe(false);
  });

  it("accepts 0 as an opt-out", () => {
    process.env.FIELDCRAFT_TELEMETRY_ENABLED = "0";
    expect(isTelemetryEnabled()).toBe(false);
  });

  it("lets the explicit option override an env opt-out", () => {
    // Per-form control is the documented contract: the option takes
    // precedence over the environment variable, in both directions.
    process.env.FIELDCRAFT_TELEMETRY_ENABLED = "false";
    expect(isTelemetryEnabled(true)).toBe(true);
  });
});

describe("telemetry defaults — browser", () => {
  function pretendBrowser() {
    // detectRuntime checks process.versions.node BEFORE window, so a browser
    // has to be simulated by removing node's fingerprint as well.
    vi.stubGlobal("window", {});
    vi.stubGlobal("document", {});
    vi.stubGlobal("process", { env: {}, versions: {} });
  }

  it("is OFF by default in a browser", () => {
    pretendBrowser();
    expect(isTelemetryEnabled()).toBe(false);
  });

  it("can still be opted INTO explicitly", () => {
    pretendBrowser();
    // A consumer who genuinely wants browser events is not blocked from
    // having them — they just have to ask.
    expect(isTelemetryEnabled(true)).toBe(true);
  });

  it("honours an explicit env opt-in, since that is also a deliberate choice", () => {
    pretendBrowser();
    vi.stubGlobal("process", {
      env: { FIELDCRAFT_TELEMETRY_ENABLED: "true" },
      versions: {},
    });
    // The browser rule is a DEFAULT, not a prohibition. Someone who sets the
    // variable has made a decision; the point is that nobody gets browser
    // telemetry without making one.
    expect(isTelemetryEnabled()).toBe(true);
  });
});
