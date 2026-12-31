/**
 * Builds the one site Vercel serves: the editor at `/` and the docs under `/docs`
 * (improvement plan, Phase 0, block 2; Pol, D-04 A). `vercel.json` runs it as `pnpm build:site`
 * and serves `apps/editor/dist`.
 *
 *   pnpm build:site
 *   pnpm --filter @vit-foundation/tileset-editor preview    # the whole site, as it deploys
 *
 * **The docs' output is copied inside the editor's.** The editor is the site's root until
 * Phase 2 moves it to `/editor`, so its `dist` is already the folder a host serves, and the
 * editor's own `vite preview` then shows the site as it deploys, which is the only way to open
 * the editor's link to the docs on this machine: the link is site-relative
 * (`apps/editor/src/links.ts`), and the editor's dev server has no `/docs`.
 *
 * The docs site already knows it lives under `/docs` (`base` in `apps/docs/astro.config.mjs`);
 * this only puts its files where that address is served from.
 *
 * Rejected: a second Vercel project for the docs (D-04 B), and Astro's `--outDir` pointed into
 * the editor's `dist`, which would make the docs' own link check read a folder it did not build.
 *
 * Order matters: `vite build` empties the editor's `dist`, so the editor is built first.
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const run = (filter) =>
  execFileSync("pnpm", ["--filter", filter, "build"], {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1" },
  });

run("@vit-foundation/tileset-editor");
run("@vit-foundation/tileset-docs");

const from = join(root, "apps/docs/dist");
const to = join(root, "apps/editor/dist/docs");
// A file of the editor's at `/docs` would be shadowed without a word.
if (existsSync(to)) {
  throw new Error("apps/editor/dist/docs exists before the docs are copied in: the editor built something there.");
}
cpSync(from, to, { recursive: true });
if (!existsSync(join(to, "index.html"))) {
  rmSync(to, { recursive: true, force: true });
  throw new Error("the docs build has no index.html");
}
console.log("site: the editor is at /, the docs are under /docs (apps/editor/dist).");
