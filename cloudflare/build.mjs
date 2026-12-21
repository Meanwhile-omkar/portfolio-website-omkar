// Builds the site as static files for Cloudflare: `npm run build:cloudflare`.
// Same as `next build`, but with STATIC_EXPORT=1 (see next.config.js), then adds the cache rules file.
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const r = spawnSync("npx", ["next", "build"], {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, STATIC_EXPORT: "1" },
});
if (r.status !== 0) process.exit(r.status ?? 1);

// Files under /_next/static/ have a content hash in their name, so browsers may keep them for a year.
writeFileSync(
  "out/_headers",
  ["/_next/static/*", "  Cache-Control: public, max-age=31536000, immutable", ""].join("\n"),
);
console.log("Static site ready in out/ (deploy: cd cloudflare && npx wrangler deploy)");
