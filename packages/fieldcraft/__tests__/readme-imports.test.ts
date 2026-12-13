import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import * as engine from "../src/index";
import * as data from "../src/data/index";
import * as adapters from "../src/adapters/index";
import * as postgres from "../src/adapters/postgres/index";
import * as supabase from "../src/adapters/supabase/index";
import * as webhook from "../src/adapters/webhook/index";
import * as templates from "../src/templates/index";

// Every name the README imports from the engine side exists at that subpath
// (the /react side is checked in packages/react/__tests__/v2/readme.test.ts).

const readme = readFileSync(resolve(__dirname, "../README.md"), "utf8");

const modules: Record<string, object> = {
  "@squaredr/fieldcraft": engine,
  "@squaredr/fieldcraft/data": data,
  "@squaredr/fieldcraft/adapters": adapters,
  "@squaredr/fieldcraft/adapters/postgres": postgres,
  "@squaredr/fieldcraft/adapters/supabase": supabase,
  "@squaredr/fieldcraft/adapters/webhook": webhook,
  "@squaredr/fieldcraft/templates": templates,
};

describe("README imports", () => {
  const imports = [...readme.matchAll(/import \{([^}]+)\} from "(@squaredr\/fieldcraft[^"]*)"/g)]
    .map((m) => ({
      from: m[2],
      names: m[1]
        .split(",")
        .map((n) => n.trim())
        .filter(Boolean),
    }))
    .filter((i) => i.from in modules);

  it("shows imports from every engine-side subpath it describes", () => {
    const shown = new Set(imports.map((i) => i.from));
    for (const path of [
      "@squaredr/fieldcraft",
      "@squaredr/fieldcraft/data",
      "@squaredr/fieldcraft/templates",
    ]) {
      expect(shown, path).toContain(path);
    }
    expect([...shown].some((p) => p.startsWith("@squaredr/fieldcraft/adapters"))).toBe(true);
  });

  it.each(imports.map((i) => [i.from, i] as const))(
    "%s exports what the README imports",
    (_, i) => {
      for (const name of i.names) {
        expect(modules[i.from], `${name} from ${i.from}`).toHaveProperty(name);
      }
    },
  );

  it("the engine options it uses exist", () => {
    for (const option of ["adapters", "draftAdapter", "onSubmit", "telemetry"]) {
      expect(readme).toContain(option);
    }
    const src = readFileSync(resolve(__dirname, "../src/engine/build-engine.ts"), "utf8");
    for (const option of ["adapters?:", "draftAdapter?:", "onSubmit?:", "telemetry?:"]) {
      expect(src, option).toContain(option);
    }
  });
});
