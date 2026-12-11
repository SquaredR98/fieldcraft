// The published package's contract, checked against what the build produced.
// Runs after `pnpm build`; any broken promise fails the build.
//   node scripts/check-dist.mjs
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const failures = [];
const check = (ok, message) => ok || failures.push(message);
const read = (path) => readFileSync(join(root, path), "utf8");
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
const gz = (path) => gzipSync(readFileSync(join(root, path))).length;

/** Budgets in gzipped bytes. Re-anchor to measurements, never to a published claim. */
const BUDGETS = {
  "dist/react/index.mjs": 100 * 1024,
  "dist/react/styles.css": 12 * 1024,
};

const REACT_SIDE = ["react", "react-dom", "radix-ui", "dompurify"];
// ESM imports and CommonJS requires alike.
const importsOf = (code) =>
  [...code.matchAll(/(?:from|import|require)\s*\(?\s*["']([^"'./][^"']*)["']/g)].map((m) => m[1]);
const isReactSide = (spec) => REACT_SIDE.some((p) => spec === p || spec.startsWith(`${p}/`));

// 1. Every export points at a file that exists.
for (const [subpath, target] of Object.entries(pkg.exports)) {
  const files = typeof target === "string" ? [target] : Object.values(target);
  for (const file of files) {
    check(existsSync(join(root, file)), `exports["${subpath}"] → ${file} is missing`);
  }
}

// 2. Engine entries (and every chunk they share) stay server-safe.
const engineFiles = readdirSync(join(root, "dist")).filter((f) => /\.(m?js)$/.test(f));
for (const file of engineFiles) {
  const code = read(`dist/${file}`);
  check(!code.includes('"use client"'), `dist/${file} must not carry "use client"`);
  const bad = importsOf(code).filter(isReactSide);
  check(bad.length === 0, `dist/${file} imports React-side packages: ${bad.join(", ")}`);
}

// 3. /react: client-only, one engine (imported by name, not bundled).
for (const file of ["dist/react/index.mjs", "dist/react/index.js"]) {
  if (!existsSync(join(root, file))) {
    continue;
  }
  const code = read(file);
  check(/^\s*["']use client["'];?/.test(code), `${file} must start with "use client"`);
  check(importsOf(code).includes("@squaredr/fieldcraft"), `${file} must import the engine by name`);
  check(!/function buildEngine\b/.test(code), `${file} bundles its own copy of the engine`);
}

// 4. The stylesheet ships, and bundlers keep it.
const css = "dist/react/styles.css";
check(
  existsSync(join(root, css)) && read(css).includes("fc-step-placeholder"),
  `${css} is missing or stale`,
);
check(
  Array.isArray(pkg.sideEffects) && pkg.sideEffects.includes(`./${css}`),
  `sideEffects must list ./${css}, or bundlers drop the import`,
);

// 5. The React side is optional peers: engine-only installs stay at zod.
for (const name of REACT_SIDE) {
  check(pkg.peerDependencies?.[name], `peerDependencies is missing ${name}`);
  check(pkg.peerDependenciesMeta?.[name]?.optional === true, `${name} must be an optional peer`);
  check(!pkg.dependencies?.[name], `${name} must not be a regular dependency`);
}

// 6. It actually imports, by its public name.
try {
  const react = await import("@squaredr/fieldcraft/react");
  for (const name of ["FormRenderer", "Form", "useEngine", "useEngineState", "useStepUrl"]) {
    check(typeof react[name] === "function", `@squaredr/fieldcraft/react has no ${name}`);
  }
} catch (error) {
  failures.push(`import("@squaredr/fieldcraft/react") failed: ${error.message}`);
}

// 7. Size budgets.
for (const [file, budget] of Object.entries(BUDGETS)) {
  if (existsSync(join(root, file))) {
    const size = gz(file);
    console.log(`${file}: ${kb(size)} gz (budget ${kb(budget)})`);
    check(size <= budget, `${file} is ${kb(size)} gz, over its ${kb(budget)} budget`);
  }
}

if (failures.length > 0) {
  console.error(`\ncheck-dist: ${failures.length} problem(s)\n  - ${failures.join("\n  - ")}`);
  process.exit(1);
}
console.log("check-dist: the package keeps its promises");
