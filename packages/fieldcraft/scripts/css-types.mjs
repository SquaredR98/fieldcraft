// Gives the stylesheet export a type, so `import "@squaredr/fieldcraft/react/styles.css"`
// typechecks under noUncheckedSideEffectImports (found by acceptance agents T4, T5).
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
writeFileSync(join(root, "dist/react/styles.css.d.ts"), "export {};\n");
