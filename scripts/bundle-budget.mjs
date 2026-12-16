/**
 * Bundle budgets (ticket 15). Run after `pnpm run build`: `pnpm run check:bundle`.
 *
 * Budgets are raw (uncompressed) sizes with ~10% headroom over the
 * 2026-12-16 baseline build (fa36e71 + ticket-15 fixes). Globe and map
 * chunks are lazy per route (only fetched on /explore and /crises), so
 * initial load is index + domain only. Any JS chunk not named below
 * must stay under the default — a new heavy chunk fails loudly until a
 * budget is consciously agreed here and in docs/performance-budgets.md.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";

const ASSETS_DIR = join(process.cwd(), "dist", "assets");
const KB = 1024;

const BUDGETS = [
  { match: "GlobeCanvas", kb: 1020, note: "lazy, /explore only (three.js)" },
  { match: "CrisisMap", kb: 1150, note: "lazy, /crises only (maplibre-gl)" },
  { match: "index-", kb: 300, note: "initial entry chunk" },
  { match: "domain-", kb: 150, note: "initial domain/data chunk" },
];
const DEFAULT_JS_KB = 60;
const DEFAULT_CSS_KB = 100;

let failed = 0;
for (const file of readdirSync(ASSETS_DIR).sort()) {
  if (!/\.(js|css)$/.test(file)) continue;
  const path = join(ASSETS_DIR, file);
  const bytes = readFileSync(path);
  const rawKb = statSync(path).size / KB;
  const gzipKb = gzipSync(bytes).length / KB;
  const budget = file.endsWith(".css")
    ? DEFAULT_CSS_KB
    : (BUDGETS.find((b) => file.includes(b.match))?.kb ?? DEFAULT_JS_KB);
  const ok = rawKb <= budget;
  if (!ok) failed += 1;
  console.log(
    `${ok ? "PASS" : "FAIL"} ${file} raw=${rawKb.toFixed(1)}kB gzip=${gzipKb.toFixed(1)}kB budget=${budget}kB`
  );
}

if (failed > 0) {
  console.error(`bundle-budget: ${failed} chunk(s) over budget`);
  process.exit(1);
}
console.log("bundle-budget: all chunks within budget");
