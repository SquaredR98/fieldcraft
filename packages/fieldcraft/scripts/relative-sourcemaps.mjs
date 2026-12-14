// tsup's CommonJS build (with splitting) writes source maps whose `sources`
// and `file` are absolute paths on the build machine. Make them relative to
// the map, so no local path ships and the maps work wherever they are.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const dist = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");
const isAbs = (p) => isAbsolute(p) || /^[a-zA-Z]:[\/]/.test(p);
const toRelative = (from, p) => relative(from, p).split(sep).join("/");

const maps = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return maps(path);
    }
    return path.endsWith(".map") ? [path] : [];
  });

let fixed = 0;
for (const path of maps(dist)) {
  const map = JSON.parse(readFileSync(path, "utf8"));
  const here = dirname(path);
  let changed = false;
  map.sources = (map.sources ?? []).map((source) => {
    if (!isAbs(source)) {
      return source;
    }
    changed = true;
    return toRelative(here, source);
  });
  if (map.file && isAbs(map.file)) {
    map.file = toRelative(here, map.file);
    changed = true;
  }
  if (changed) {
    writeFileSync(path, JSON.stringify(map));
    fixed++;
  }
}
console.log(`relative-sourcemaps: ${fixed} map(s) made relative`);
