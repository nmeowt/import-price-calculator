// Rewrites `@/x` import specifiers to relative paths in the emitted .d.ts tree
// so ts-morph (which has no tsconfig `paths` mapping) can resolve cross-file
// types when /design-sync extracts component prop interfaces.
//
// The emitted tree (dist/types) mirrors src/, and `@` aliases the src root,
// so `@/x` from a file at dist/types/<rel> becomes <relPrefix>/x where
// relPrefix is the relative path from that file's dir back to dist/types.
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "dist", "types");

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (p.endsWith(".d.ts")) out.push(p);
  }
  return out;
}

let touched = 0;
for (const file of walk(root)) {
  const src = readFileSync(file, "utf8");
  let relPrefix = relative(dirname(file), root).split("\\").join("/");
  if (relPrefix === "") relPrefix = ".";
  const next = src.replace(/(["'])@\//g, (_m, q) => `${q}${relPrefix}/`);
  if (next !== src) {
    writeFileSync(file, next);
    touched += 1;
  }
}
console.error(`rewrite-dts-aliases: rewrote @/ specifiers in ${touched} .d.ts file(s)`);
