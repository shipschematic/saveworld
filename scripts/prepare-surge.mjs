import { copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";

// Surge serves 200.html as the SPA fallback for unknown routes, so a direct
// hit on e.g. /crises returns the app shell instead of a 404. (The former
// Cloudflare-style public/_redirects artefact was removed in ticket 40:
// Surge ignores it, and this copy is the only SPA fallback.)
const distDir = join(process.cwd(), "dist");
const indexPath = join(distDir, "index.html");
const fallbackPath = join(distDir, "200.html");

if (!existsSync(indexPath)) {
  console.error(
    `prepare-surge: ${indexPath} not found — run \`vite build\` first.`
  );
  process.exit(1);
}

copyFileSync(indexPath, fallbackPath);
console.log("prepare-surge: copied dist/index.html -> dist/200.html");
