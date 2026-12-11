import { fileURLToPath } from "node:url";

// The Lab runs 2.0 from source, under the import paths it will ship with:
//   @squaredr/fieldcraft                  → packages/fieldcraft/src
//   @squaredr/fieldcraft/react            → packages/react/src
//   @squaredr/fieldcraft/react/styles.css → packages/react/dist/styles.css
//                                           (pnpm --filter @squaredr/fieldcraft-react-src build:css)
// Source, not dist: Vite does not watch a package's dist through an alias, so
// a dist target kept serving a stale engine after a rebuild. The stylesheet is
// the exception: Tailwind has to compile it first. Exact matches only.
//
// Located through the engine package's own exports, so it works from
// importers that do not depend on @squaredr/fieldcraft.
const entry = import.meta.resolve("@squaredr/fieldcraft");
const engine = fileURLToPath(new URL("../src/index.ts", entry));
const react = fileURLToPath(new URL("../../react/src/index.ts", entry));
const styles = fileURLToPath(new URL("../../react/dist/styles.css", entry));

export const engineAlias = [
  { find: /^@squaredr\/fieldcraft$/, replacement: engine },
  { find: /^@squaredr\/fieldcraft\/react$/, replacement: react },
  { find: /^@squaredr\/fieldcraft\/react\/styles\.css$/, replacement: styles },
];

/** Build-time constants the 2.0 source expects (its build fills them in). */
export const engineDefine = { __PKG_VERSION__: JSON.stringify("2.0.0-dev") };
