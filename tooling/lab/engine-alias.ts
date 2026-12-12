import { fileURLToPath } from "node:url";

// The Lab runs 2.0 from source, under the import paths it will ship with:
//   @squaredr/fieldcraft                  → packages/fieldcraft/src
//   @squaredr/fieldcraft/react            → packages/react/src
//   @squaredr/fieldcraft/react/fields     → packages/react/src/fields.ts
//   @squaredr/fieldcraft/react/styles.css → packages/react/dist/styles.css
//     (rebuild it with: pnpm --filter @squaredr/fieldcraft-react-src build:css)
// Source, not dist: Vite does not watch a package's dist through an alias, so
// a dist target kept serving a stale engine after a rebuild. The stylesheet is
// the exception: Tailwind has to compile it first. Exact matches only.
//
// Located through the engine package's own exports, so it works from
// importers that do not depend on @squaredr/fieldcraft.
const entry = import.meta.resolve("@squaredr/fieldcraft");
const engine = fileURLToPath(new URL("../src/index.ts", entry));
const react = fileURLToPath(new URL("../../react/src/index.ts", entry));
const fields = fileURLToPath(new URL("../../react/src/fields.ts", entry));
const styles = fileURLToPath(new URL("../../react/dist/styles.css", entry));

export const engineAlias = [
  { find: /^@squaredr\/fieldcraft$/, replacement: engine },
  { find: /^@squaredr\/fieldcraft\/react$/, replacement: react },
  { find: /^@squaredr\/fieldcraft\/react\/fields$/, replacement: fields },
  { find: /^@squaredr\/fieldcraft\/react\/styles\.css$/, replacement: styles },
];
