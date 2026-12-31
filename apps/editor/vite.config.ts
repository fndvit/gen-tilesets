import { readFileSync } from "node:fs";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig, type Plugin } from "vite";
import { siteOrigin, withOrigin } from "./src/site.ts";

/**
 * **Invariant E2** — *the editor's preview component and its `engineVersion`
 * writer come from a single pinned version of the engine and renderer package.*
 *
 * `09` §3.1: `engineVersion` is truthful only if they are the same package. "An
 * editor previewing with engine 1.5 while stamping 1.4 shows the author a
 * picture no consumer of that file will get." This is the *one implementation* principle (`CLAUDE.md`) applied to the
 * editor's own build, and the cheapest instance of it in the package: one
 * dependency entry rather than two.
 *
 * Read from the workspace package that `@vit-foundation/gen-tilesets` resolves to, so the
 * number the editor stamps and the code it previews with cannot diverge. Writing
 * it by hand anywhere would create the second source of truth E2 exists to
 * prevent.
 */
const enginePkg = JSON.parse(
  readFileSync(new URL("../../packages/tileset/package.json", import.meta.url), "utf8"),
) as { version: string };

/**
 * Fills `%SITE_ORIGIN%` in `index.html`, so the link-preview tags are absolute
 * and point at the deployment being built (`src/site.ts` has the reasoning and
 * both functions; this is only the hook). `transformIndexHtml` runs for the dev
 * server too, where no Vercel variable is set and the production address
 * stands in.
 */
const siteOriginPlugin: Plugin = {
  name: "site-origin",
  transformIndexHtml: (html) => withOrigin(html, siteOrigin(process.env)),
};

export default defineConfig({
  plugins: [svelte(), siteOriginPlugin],
  define: {
    __ENGINE_VERSION__: JSON.stringify(enginePkg.version),
  },
  // The demo holds 5173, so the two can run side by side.
  server: { port: 5174 },
});
