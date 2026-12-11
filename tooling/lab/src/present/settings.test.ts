import { describe, it, expect } from "vitest";
import { FORMATS, PACE, resolvePresent } from "./settings";

describe("resolvePresent", () => {
  it("is off unless ?present is set", () => {
    expect(resolvePresent("")).toBeNull();
    expect(resolvePresent("?scenario=x")).toBeNull();
  });

  it("defaults to 16:9, the default pace, and no autoplay", () => {
    expect(resolvePresent("?present=1")).toEqual({
      format: "16x9",
      pace: PACE.default,
      autoplay: false,
    });
  });

  it.each(Object.keys(FORMATS))("accepts the %s format", (format) => {
    expect(resolvePresent(`?present=1&format=${format}`)?.format).toBe(format);
  });

  it("falls back to 16:9 for an unknown format", () => {
    expect(resolvePresent("?present=1&format=4x3")?.format).toBe("16x9");
  });

  it("reads the pace in milliseconds and clamps it to a usable range", () => {
    expect(resolvePresent("?present=1&pace=900")?.pace).toBe(900);
    expect(resolvePresent("?present=1&pace=5")?.pace).toBe(PACE.min);
    expect(resolvePresent("?present=1&pace=999999")?.pace).toBe(PACE.max);
  });

  it.each(["abc", "-3", "1.5", "0x10", ""])("ignores a junk pace of %j", (raw) => {
    expect(resolvePresent(`?present=1&pace=${raw}`)?.pace).toBe(PACE.default);
  });

  it("turns autoplay on only for autoplay=1", () => {
    expect(resolvePresent("?present=1&autoplay=1")?.autoplay).toBe(true);
    expect(resolvePresent("?present=1&autoplay=yes")?.autoplay).toBe(false);
  });

  it("defines exact pixel canvases for every format", () => {
    expect(FORMATS["16x9"]).toMatchObject({ width: 1920, height: 1080 });
    expect(FORMATS["1x1"]).toMatchObject({ width: 1080, height: 1080 });
    expect(FORMATS["4x5"]).toMatchObject({ width: 1080, height: 1350 });
    expect(FORMATS["9x16"]).toMatchObject({ width: 1080, height: 1920 });
  });
});
