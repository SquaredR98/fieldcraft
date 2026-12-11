import { fileURLToPath } from "node:url";

// The Lab shows the 2.0 engine, from source. The form on stage is still the
// 1.x React renderer (frozen until the React phase), which imports its engine
// from @squaredr/fieldcraft-core, as does the scenarios package. Both that
// import and @squaredr/fieldcraft itself resolve to packages/fieldcraft/src,
// whose public API is a superset of 1.x. Source, not dist: Vite does not
// watch a package's dist through an alias, so a dist target kept serving a
// stale engine after a rebuild. From source, every change shows at once.
// The 1.x import goes through src/engine-shim.ts, which lets the Lab reach
// the real engine behind the renderer's 1.x-only wrapper. Exact matches
// only: nothing else is redirected.
//
// Located through the package's own exports, so it works from importers that
// do not depend on @squaredr/fieldcraft.
const entry = import.meta.resolve("@squaredr/fieldcraft");
const source = fileURLToPath(new URL("../src/index.ts", entry));
const shim = fileURLToPath(new URL("./src/engine-shim.ts", import.meta.url));

export const engineAlias = [
  { find: /^@squaredr\/fieldcraft-core$/, replacement: shim },
  { find: /^@squaredr\/fieldcraft$/, replacement: source },
];
