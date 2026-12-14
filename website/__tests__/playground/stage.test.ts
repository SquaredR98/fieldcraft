import { describe, expect, it } from "vitest";
import { layouts } from "@squaredr/fieldcraft/react";
import { STAGE_LAYOUTS } from "@/lib/playground/stage";

describe("the layout switch", () => {
  it("offers exactly the layouts the renderer ships", () => {
    expect(STAGE_LAYOUTS.map((l) => l.id).sort()).toEqual(Object.keys(layouts).sort());
  });
});
