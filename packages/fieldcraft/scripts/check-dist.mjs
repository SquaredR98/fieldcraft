// The published package's contract, checked against what the build produced.
// Runs after `pnpm build`; any broken promise fails the build.
//   node scripts/check-dist.mjs
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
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
  // Measured 2026-12-13: 13.3 (the layouts' CSS: split, stepper, dialog, review, skeleton).
  "dist/react/styles.css": 14 * 1024,
};

/**
 * What an app downloads (gzipped), measured by bundling a small app the way
 * an app's bundler would (tree-shaken, split). Field components load on
 * demand (REACT-17), so these, not the size of one file, are what users pay.
 */
const APP_BUDGETS = {
  /** Before any field: the renderer, hooks and shared parts. */
  initial: 30 * 1024,
  /** A contact form: initial plus the short text, email and long text fields. */
  contact: 34 * 1024,
  /** The largest single field chunk (the date picker and its libraries). */
  // Measured 2026-12-12: initial 18.7, contact 22.2, largest (date range) 33.1.
  // Measured 2026-12-13, after the layouts (L1-L6), with the pieces only some
  // forms use loading on demand: initial 28.5, contact 32.0, largest 33.3.
  // (As one file the initial would be 25.4: esbuild splits shared code into
  // small chunks; Rollup-based bundlers split less.)
  largestField: 37 * 1024,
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

// 2b. Database clients stay out of the engine, and each adapter brings only its own.
const DB = ["postgres", "drizzle-orm", "@paralleldrive/cuid2", "@supabase/supabase-js"];
const isDb = (spec) => DB.some((p) => spec === p || spec.startsWith(`${p}/`));
/** A built file and every chunk it imports, as import specifiers. */
const reach = (file, seen = new Set()) => {
  if (seen.has(file) || !existsSync(join(root, file))) {
    return [];
  }
  seen.add(file);
  const code = read(file);
  const local = [...code.matchAll(/from\s*["'](\.{1,2}\/[^"']+)["']/g)].map((m) =>
    join(dirname(file), m[1]).replaceAll("\\", "/"),
  );
  return [...importsOf(code), ...local.flatMap((f) => reach(f, seen))];
};
const ADAPTER_CLIENTS = {
  postgres: ["postgres", "drizzle-orm", "@paralleldrive/cuid2"],
  supabase: ["@supabase/supabase-js"],
  webhook: [],
};
// Every export reaches only the client of the adapter it is named after, and
// any other export none: an `/adapters` barrel made every app install drizzle.
for (const [subpath, target] of Object.entries(pkg.exports)) {
  const file = typeof target === "object" ? target.import : undefined;
  if (!file?.endsWith(".mjs")) {
    continue;
  }
  const adapter = /^\.\/adapters\/([a-z]+)$/.exec(subpath)?.[1];
  const own = (adapter && ADAPTER_CLIENTS[adapter]) || [];
  const stray = reach(file.replace(/^\.\//, "")).filter(
    (s) => isDb(s) && !own.some((a) => s === a || s.startsWith(`${a}/`)),
  );
  check(
    stray.length === 0,
    `exports["${subpath}"] reaches database clients: ${[...new Set(stray)].join(", ")}`,
  );
}

// 2c. /lean never reaches zod, by any subpath: leaving it out is its purpose.
{
  const zod = reach("dist/lean.mjs").filter((s) => s === "zod" || s.startsWith("zod/"));
  check(zod.length === 0, `dist/lean.mjs reaches ${[...new Set(zod)].join(", ")}`);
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

// 4a. The stylesheet import typechecks (it has its own declaration).
const cssTypes = "dist/react/styles.css.d.ts";
check(existsSync(join(root, cssTypes)), `${cssTypes} is missing`);

// 4c. The stylesheet styles the form, never the page it sits in: no rule on
// :root, html, body, :host or a bare * (Tailwind's inert --tw-* fallbacks aside).
// Tailwind's own @supports fallback for browsers without @property (Safari
// < 16.4, Firefox < 128) is left out: modern browsers never apply it.
{
  const FALLBACK = "color:rgb(from red r g b)";
  const PAGE_ROOT = /^(:root|html|body|:host)(?![\w-])/;
  const EVERY_ELEMENT =
    /^(\*|::?(before|after|backdrop|placeholder|marker|selection|file-selector-button))/;
  const TOKEN = /(^|;)--(background|primary|border|muted|radius):/;

  const rules = [...read(css).matchAll(/([^{}@;]+)\{([^{}]*)\}/g)].filter(
    (m) =>
      !read(css)
        .slice(Math.max(0, m.index - 80), m.index)
        .includes(FALLBACK),
  );
  const pageWide = [];
  for (const [, selectors, body] of rules) {
    const global = selectors
      .split(",")
      .map((s) => s.trim())
      .some((s) => PAGE_ROOT.test(s) || EVERY_ELEMENT.test(s));
    const declarations = body
      .split(";")
      .map((d) => d.trim())
      .filter(Boolean);
    if (global && declarations.some((d) => !d.startsWith("--tw-"))) {
      pageWide.push(selectors.trim());
    }
  }
  check(pageWide.length === 0, `${css} styles the host page: ${pageWide.slice(0, 4).join(" | ")}`);

  // The default tokens are @property defaults, never set by a rule, so a host's
  // own :root values still reach the form (theming: auto-inherit).
  const setsToken = rules.filter(
    ([, selectors, body]) => !selectors.trim().startsWith("property ") && TOKEN.test(body),
  );
  const firstToken = setsToken[0]?.[1]?.trim();
  check(
    setsToken.length === 0,
    `${css} sets the default tokens in a rule, overriding the host's: ${firstToken}`,
  );
}

// 4b. The licence and the third-party credit ship (CC BY 4.0 requires the credit).
for (const file of ["LICENSE", "NOTICE"]) {
  check(
    existsSync(join(root, file)) && pkg.files.includes(file),
    `${file} must exist and be listed in "files"`,
  );
}
check(
  existsSync(join(root, "NOTICE")) && /libaddressinput[\s\S]*CC BY 4\.0/.test(read("NOTICE")),
  "NOTICE must credit Google libaddressinput (CC BY 4.0) for the address formats",
);

// 4c. Every third-party package bundled into dist (found in its source maps)
// is credited in NOTICE with its licence: the licences require the notice to
// travel with the code.
{
  const bundled = new Set();
  const packageOf = (source) => {
    const at = source.lastIndexOf("node_modules/");
    if (at < 0) {
      return null;
    }
    const [scope, name] = source.slice(at + 13).split("/");
    return scope.startsWith("@") ? `${scope}/${name}` : scope;
  };
  const sourceMaps = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        return sourceMaps(path);
      }
      return path.endsWith(".map") ? [path] : [];
    });
  for (const map of sourceMaps(join(root, "dist"))) {
    for (const source of JSON.parse(readFileSync(map, "utf8")).sources ?? []) {
      const name = packageOf(source);
      if (name) {
        bundled.add(name);
      }
    }
  }
  // lucide-react's icons resolve to a "shared" folder of its own.
  bundled.delete("shared");
  const notice = existsSync(join(root, "NOTICE")) ? read("NOTICE") : "";
  const missing = [...bundled].filter((name) => !notice.includes(`\n${name} `));
  check(missing.length === 0, `NOTICE must credit the bundled ${missing.join(", ")}`);
}

// 4d. No path from the build machine ships (it names the user and the layout).
{
  const shipped = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const path = join(dir, entry.name);
      return entry.isDirectory() ? shipped(path) : [path];
    });
  const LOCAL_PATH =
    /[a-zA-Z]:\\\\(Users|home)\\\\|[a-zA-Z]:\/(Users|home)\/|"\/(Users|home)\/[^/"]+\//;
  const leaking = shipped(join(root, "dist")).filter((path) =>
    LOCAL_PATH.test(readFileSync(path, "utf8")),
  );
  check(leaking.length === 0, `dist holds local paths: ${leaking.slice(0, 3).join(", ")}`);
}

// 4e. Telemetry reports the version being published (set by tsup's define).
{
  const code = engineFiles.map((f) => read(`dist/${f}`)).join("\n");
  check(!code.includes("__PKG_VERSION__"), "dist holds an unreplaced __PKG_VERSION__");
  check(
    code.includes(`"${pkg.version}" : "dev"`),
    `telemetry does not report ${pkg.version}`,
  );
}

// 4f. Declarations import only what a user has installed: this package, its
// dependencies and its peers. A bundled library's types (clsx, cva,
// react-day-picker…) are not installed, so with skipLibCheck: false they fail.
{
  const declarations = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        return declarations(path);
      }
      return /\.d\.m?ts$/.test(entry.name) ? [path] : [];
    });
  const installed = new Set([
    pkg.name,
    ...Object.keys(pkg.dependencies ?? {}),
    ...Object.keys(pkg.peerDependencies ?? {}),
  ]);
  const packageOf = (spec) => spec.split("/").slice(0, spec.startsWith("@") ? 2 : 1).join("/");
  const COMMENTS = /\/\*[\s\S]*?\*\/|\/\/[^\n]*/g;
  const stray = new Set();
  for (const file of declarations(join(root, "dist"))) {
    const types = readFileSync(file, "utf8").replace(COMMENTS, "");
    for (const [, spec] of types.matchAll(/(?:from|import)\s*\(?\s*["']([^"'.][^"']*)["']/g)) {
      if (!installed.has(packageOf(spec))) {
        stray.add(`${spec} (${file.slice(root.length + 1)})`);
      }
    }
  }
  check(
    stray.size === 0,
    `declarations import packages users do not install: ${[...stray].join(", ")}`,
  );
}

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

// 8. What an app downloads: the engine as an app bundles it (zod included;
// the lean engine without it), then the renderer on top. React, React DOM
// and Radix are the app's own and not measured here; a real Vite app's first
// load is in acceptance/ (2026-12-13: about 185 KB gz with React).
await measureEngines();
await measureApp();

function slash(path) {
  return path.replaceAll("\\", "/");
}

/** Where an import resolves to on disk, or null for a bare package name. */
function resolvedPath(args) {
  if (isAbsolute(args.path)) {
    return args.path;
  }
  return args.path.startsWith(".") ? join(args.resolveDir, args.path) : null;
}

// An app imports the package by name, so its bundler honours the package's
// "sideEffects" (only CSS has any). The probe imports by path, so it says the
// same thing explicitly.
function packageSideEffects() {
  return {
    name: "package-side-effects",
    setup(b) {
      b.onResolve({ filter: /.*/ }, (args) => {
        const path = resolvedPath(args);
        return path && /[\/]dist[\/]react[\/]/.test(path)
          ? { path, sideEffects: false }
          : undefined;
      });
    },
  };
}

/** Bundles a small app (FormRenderer + useEngine) the way an app's bundler would. */
async function bundleProbe() {
  const { build } = await import("esbuild");
  const entry = slash(join(root, "dist/react/index.mjs"));
  const probe = `import { FormRenderer, useEngine } from "${entry}";`;
  return build({
    stdin: {
      contents: `${probe} console.log(FormRenderer, useEngine);`,
      resolveDir: root,
      loader: "js",
    },
    bundle: true,
    splitting: true,
    format: "esm",
    minify: true,
    write: false,
    outdir: join(root, ".app-probe"),
    metafile: true,
    logLevel: "silent",
    external: [
      "@squaredr/fieldcraft",
      "react",
      "react-dom",
      "react/jsx-runtime",
      "radix-ui",
      "dompurify",
    ],
    plugins: [packageSideEffects()],
  });
}

/** Gzipped sizes of what loads first, for a contact form, and the largest field. */
function sizesOf(result) {
  const files = new Map(result.outputFiles.map((f) => [slash(f.path), f.contents]));
  const outputs = Object.fromEntries(
    Object.entries(result.metafile.outputs).map(([path, info]) => [slash(join(root, path)), info]),
  );
  const size = (path) => gzipSync(files.get(path)).length;
  /** A file and every chunk it imports statically: what loads together. */
  const withStatic = (path, seen = new Set()) => {
    if (seen.has(path)) {
      return seen;
    }
    seen.add(path);
    for (const imp of outputs[path]?.imports ?? []) {
      if (imp.kind === "import-statement" && !imp.external) {
        withStatic(slash(join(root, imp.path)), seen);
      }
    }
    return seen;
  };
  const sum = (paths) => [...paths].reduce((total, path) => total + size(path), 0);
  const entryOf = (path) => outputs[path].entryPoint ?? "";
  const initial = withStatic(Object.keys(outputs).find((path) => entryOf(path) === "<stdin>"));
  const fieldChunk = (name) =>
    Object.keys(outputs).find((path) => entryOf(path).includes(`/${name}-`));
  const contact = new Set(initial);
  for (const name of ["ShortTextField", "EmailField", "LongTextField"]) {
    for (const path of withStatic(fieldChunk(name))) {
      contact.add(path);
    }
  }
  const largest = Object.keys(outputs)
    .filter((path) => /Field-/.test(entryOf(path)))
    .map((path) => {
      const extra = [...withStatic(path)].filter((p) => !initial.has(p));
      return { name: entryOf(path).match(/(\w+Field)-/)?.[1], bytes: sum(extra) };
    })
    .sort((a, b) => b.bytes - a.bytes)[0];
  return {
    initial: sum(initial),
    contact: sum(contact),
    largestField: largest.bytes,
    largestName: largest.name,
  };
}

async function measureEngines() {
  /** Engine budgets in gzipped bytes. Measured 2026-12-13: full 34.3, lean 24.8. */
  const ENGINE_BUDGETS = {
    "@squaredr/fieldcraft": 36 * 1024,
    "@squaredr/fieldcraft/lean": 26 * 1024,
  };
  const { build } = await import("esbuild");
  const probes = {
    "@squaredr/fieldcraft": ["dist/index.mjs", "createEngine"],
    "@squaredr/fieldcraft/lean": ["dist/lean.mjs", "createFlowEngine"],
  };
  for (const [name, [file, fn]] of Object.entries(probes)) {
    const contents = `import { ${fn} } from "${slash(join(root, file))}"; console.log(${fn});`;
    const result = await build({
      stdin: { contents, resolveDir: root, loader: "js" },
      bundle: true,
      format: "esm",
      minify: true,
      write: false,
      logLevel: "silent",
    });
    const size = gzipSync(
      Buffer.concat(result.outputFiles.map((f) => Buffer.from(f.contents))),
    ).length;
    console.log(`engine, ${name}: ${kb(size)} gz (budget ${kb(ENGINE_BUDGETS[name])})`);
    check(
      size <= ENGINE_BUDGETS[name],
      `${name} is ${kb(size)} gz, over its ${kb(ENGINE_BUDGETS[name])} budget`,
    );
  }
}

async function measureApp() {
  const report = sizesOf(await bundleProbe());
  const line = (label, key) =>
    `app, ${label}: ${kb(report[key])} gz (budget ${kb(APP_BUDGETS[key])})`;
  console.log(line("initial", "initial"));
  console.log(line("contact form", "contact"));
  console.log(line(`largest field (${report.largestName})`, "largestField"));
  for (const [key, budget] of Object.entries(APP_BUDGETS)) {
    check(
      report[key] <= budget,
      `app ${key} is ${kb(report[key])} gz, over its ${kb(budget)} budget`,
    );
  }
}

if (failures.length > 0) {
  console.error(`\ncheck-dist: ${failures.length} problem(s)\n  - ${failures.join("\n  - ")}`);
  process.exit(1);
}
console.log("check-dist: the package keeps its promises");
