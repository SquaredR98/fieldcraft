import { describe, expect, it } from "vitest";
import { playgroundHref, readPlaygroundPath } from "@/utils/playground/route";

describe("readPlaygroundPath", () => {
  it.each([
    ["/playground/showcase-checkout", { view: "studio", scenario: "showcase-checkout" }],
    ["/playground/showcase-checkout/present", { view: "present", scenario: "showcase-checkout" }],
    ["/playground/layouts/spread/crm", { view: "layouts" }],
    ["/playground/layouts", { view: "layouts" }],
    ["/playground", { view: "studio" }],
    [null, { view: "studio" }],
  ] as const)("%s", (path, expected) => {
    expect(readPlaygroundPath(path)).toEqual(expected);
  });
});

describe("playgroundHref", () => {
  it("links each view, keeping the scenario where it has one", () => {
    expect(playgroundHref("studio", "a")).toBe("/playground/a");
    expect(playgroundHref("present", "a")).toBe("/playground/a/present");
    expect(playgroundHref("layouts", "a")).toBe("/playground/layouts");
  });

  it("without a scenario, studio and present start at the first one", () => {
    expect(playgroundHref("studio")).toBe("/playground");
    expect(playgroundHref("present")).toBe("/playground");
  });

  it("encodes ids", () => {
    expect(playgroundHref("studio", "a b")).toBe("/playground/a%20b");
  });
});
