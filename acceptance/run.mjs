// Consumer acceptance: the packed package, installed with plain npm into fresh
// apps outside the monorepo, as a user gets it. One line per check; full logs
// in files, so neither people nor models read build output that passed.
//   node acceptance/run.mjs              build, pack, run every app
//   node acceptance/run.mjs vite next    only these apps
//   node acceptance/run.mjs --no-build   reuse the last build
//   node acceptance/run.mjs --kit        only make the agent kit (see README)
import { execSync, spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "..");
const pkgDir = join(repo, "packages/fieldcraft");
const out = join(tmpdir(), "fc-acceptance");
const args = process.argv.slice(2);
const only = args.filter((a) => !a.startsWith("--"));
const APPS = ["node-engine", "vite-react", "next-ssr"].filter(
  (app) => only.length === 0 || only.some((o) => app.startsWith(o)),
);
const fwd = (p) => p.replaceAll("\\", "/");
const results = [];

function sh(cmd, cwd, log, env = {}) {
  try {
    const text = execSync(cmd, {
      cwd,
      stdio: "pipe",
      encoding: "utf8",
      env: { ...process.env, CI: "1", ...env },
    });
    if (log) writeFileSync(log, text, { flag: "a" });
    return { ok: true };
  } catch (error) {
    if (log) writeFileSync(log, `${error.stdout ?? ""}\n${error.stderr ?? ""}`, { flag: "a" });
    return { ok: false };
  }
}

function report(name, ok, log) {
  results.push({ name, ok });
  const tail = ok || !log ? "" : `\n${readFileSync(log, "utf8").trim().split("\n").slice(-12).join("\n")}`;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || !log ? "" : `  (log: ${fwd(log)})`}${tail}`);
}

/** The scenario scripts from tooling/scenarios, bundled against the packed package. */
async function bundleScenarios(dest) {
  const require = createRequire(join(pkgDir, "package.json"));
  const { build } = require("esbuild");
  await build({
    entryPoints: [join(here, "apps/node-engine/scenarios-entry.ts")],
    bundle: true,
    format: "esm",
    platform: "node",
    outfile: join(dest, "scenarios.mjs"),
    external: ["@squaredr/fieldcraft"],
    alias: { "@squaredr/fieldcraft-core": "@squaredr/fieldcraft" },
    logLevel: "silent",
  });
}

async function waitFor(url, ms = 60000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      if ((await fetch(url)).ok) return true;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

/** Starts the app's server, runs its browser check, stops the server. */
async function browserCheck(app, dest, log) {
  const { start, port } = JSON.parse(readFileSync(join(dest, "package.json"), "utf8")).acceptance;
  const server = spawn(start, { cwd: dest, shell: true, stdio: "ignore", env: { ...process.env, PORT: String(port) } });
  try {
    if (!(await waitFor(`http://localhost:${port}/`))) {
      writeFileSync(log, `server did not start: ${start}\n`, { flag: "a" });
      return false;
    }
    const playwright = fwd(join(repo, "node_modules/.pnpm/node_modules/playwright"));
    return sh("node e2e.mjs", dest, log, {
      PLAYWRIGHT: playwright,
      BASE_URL: `http://localhost:${port}`,
    }).ok;
  } finally {
    if (process.platform === "win32") {
      sh(`taskkill /pid ${server.pid} /T /F`, dest);
    } else {
      server.kill();
    }
  }
}

if (!args.includes("--no-build")) {
  const log = join(tmpdir(), "fc-acceptance-build.log");
  rmSync(log, { force: true });
  if (!sh("pnpm build", pkgDir, log).ok && !existsSync(join(pkgDir, "dist/react/index.mjs"))) {
    report("build", false, log);
    process.exit(1);
  }
}
mkdirSync(out, { recursive: true });
const packed = execSync(`npm pack --pack-destination "${out}" --silent`, { cwd: pkgDir, encoding: "utf8" })
  .trim()
  .split("\n")
  .pop();
const tarball = fwd(join(out, packed));
console.log(`packed  ${tarball}`);

// --kit: one folder to hand to an agent or another model. The tarball and the
// public docs only (no source), the brief, the task cards, a findings folder.
if (args.includes("--kit")) {
  const kit = join(out, "kit");
  rmSync(kit, { recursive: true, force: true });
  mkdirSync(join(kit, "docs"), { recursive: true });
  cpSync(join(out, packed), join(kit, "fieldcraft.tgz"));
  cpSync(join(pkgDir, "README.md"), join(kit, "docs/README.md"));
  cpSync(join(pkgDir, "NOTICE"), join(kit, "docs/NOTICE"));
  cpSync(join(repo, "website/content/docs-v2"), join(kit, "docs/docs-v2"), {
    recursive: true,
    filter: (p) => !p.endsWith("STATUS.md"),
  });
  cpSync(join(here, "agents/BRIEF.md"), join(kit, "BRIEF.md"));
  cpSync(join(here, "agents/tasks"), join(kit, "tasks"), { recursive: true });
  mkdirSync(join(kit, "findings"), { recursive: true });
  console.log(`kit     ${fwd(kit)}`);
  if (only.length === 0) process.exit(0);
}

for (const app of APPS) {
  const dest = join(out, app);
  const log = join(out, `${app}.log`);
  rmSync(dest, { recursive: true, force: true });
  rmSync(log, { force: true });
  cpSync(join(here, "apps", app), dest, { recursive: true, filter: (p) => !p.includes("node_modules") });
  const pj = JSON.parse(readFileSync(join(dest, "package.json"), "utf8"));
  pj.dependencies["@squaredr/fieldcraft"] = `file:${tarball}`;
  writeFileSync(join(dest, "package.json"), JSON.stringify(pj, null, 2));
  if (app === "node-engine") await bundleScenarios(dest);

  const installed = sh("npm install --no-audit --no-fund --loglevel=error", dest, log).ok;
  report(`${app}: install`, installed, log);
  if (!installed) continue;
  report(`${app}: typecheck, build, run`, sh("npm run check", dest, log).ok, log);
  if (pj.acceptance) report(`${app}: in the browser`, await browserCheck(app, dest, log), log);
}

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed} passed, ${failed} failed  (apps in ${fwd(out)})`);
process.exit(failed ? 1 : 0);
