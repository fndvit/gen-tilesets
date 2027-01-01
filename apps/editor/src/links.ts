/**
 * The product's name as the editor shows it, and the ways out of the editor
 * (improvement plan, Phase 0, block 1; Pol, D-02 A).
 *
 * Until this block a visitor could not tell what product they were in, and the
 * only outbound link showed after a zip export. The name now leads the
 * preview's top bar (`PreviewTopBar`), and "?" in the sidebar's top bar opens a
 * Help menu with these links and the version (`SidebarTopBar`).
 *
 * One module, so the name and each address are written once. It holds no
 * component logic: a test reads it without the Svelte transform.
 */

/**
 * The docs site's front page. **Site-relative, on purpose**: the docs are built
 * into this same site, under `/docs` (improvement plan, Phase 0, block 2; Pol,
 * D-04 A; `scripts/build-site.mjs`). The work is looked at on Vercel preview
 * deployments and reaches production once, at the end (the plan's decision
 * 12), so an absolute address would send a preview's visitor to production's
 * docs, which are older or not there at all. A relative one opens the docs that
 * were built with the editor that links to them.
 *
 * Its cost: the editor's dev server (`pnpm dev`) serves no `/docs`, so the link
 * has no target there. `pnpm build:site`, then the editor's `preview`, shows the
 * site as it deploys.
 *
 * `links.test.ts` holds this to the `base` in `apps/docs/astro.config.mjs`.
 */
export const DOCS_URL = "/docs/";

/**
 * The guide the post-export window links to (`export-next.ts`, `SidebarTopBar`):
 * from the editor's export to tiles on screen. Under {@link DOCS_URL}, so one
 * edit moves both.
 */
export const GETTING_STARTED_URL = `${DOCS_URL}guides/getting-started/`;

/**
 * The guide's "No build step" section: the complete plain HTML page, with the
 * package loaded from a CDN. The post-export window links it for someone who
 * writes the page themselves, because the window holds no code (Pol,
 * 2027-01-01, the plan's decision 14: code stays in the docs).
 * `links.test.ts` holds the fragment to a heading the guide has.
 */
export const NO_BUILD_URL = `${GETTING_STARTED_URL}#no-build-step`;

/**
 * The page written for a coding agent (`guides/agents.md`). The post-export
 * window's prompt sends an agent here (`agentPrompt`, `export-next.ts`).
 */
export const AGENT_GUIDE_URL = `${DOCS_URL}guides/agents/`;

/**
 * A site-relative address as a full one, on `origin`.
 *
 * The addresses above are relative so a link opens the docs built with this
 * editor. A prompt is different: it is pasted into another program, which has
 * no page to resolve a relative address against. So the window passes the
 * page's own origin, and a preview deployment's prompt names that preview's
 * docs, as its links do.
 *
 * **Its limit:** from the dev server (`pnpm dev`) the origin is `localhost`,
 * which serves no `/docs`, and an agent could not reach it in any case.
 * `pnpm build:site`, then the editor's `preview`, shows it as it deploys.
 */
export function onOrigin(address: string, origin: string): string {
  return new URL(address, origin).href;
}

/**
 * The product's name. **Only the product's**: the package is still
 * `@vit-foundation/gen-tilesets` until the rename block, and code terms
 * (`Tileset`, `TileState`, `TileAsset`) never change (`CLAUDE.md`).
 */
export const PRODUCT_NAME = "Tilefall";

export interface HelpLink {
  /** The menu item's words. Unique: `Menu` keys its items by label. */
  label: string;
  /** Absolute for another site. Site-relative for the docs: see {@link DOCS_URL}. */
  href: string;
}

/**
 * The Help menu's links, in the order a newcomer needs them: how to use it,
 * the source, the package.
 *
 * **Docs is the docs' front page**, which sends a reader on by what they have
 * (a plain page, a bundler, Svelte). The post-export window links the
 * getting-started guide instead, because someone who has just exported is
 * already on that path.
 *
 * GitHub and npm carry the package's current name. They change with the rename.
 */
export const HELP_LINKS: readonly HelpLink[] = [
  { label: "Docs", href: DOCS_URL },
  { label: "GitHub", href: "https://github.com/fndvit/gen-tilesets" },
  { label: "npm", href: "https://www.npmjs.com/package/@vit-foundation/gen-tilesets" },
];

/**
 * The line under the Help menu's items. "Package version", not "Version": the
 * editor has no version of its own, and this is the number a developer
 * installs and the one Export stamps into the file as `engineVersion`
 * (Invariant **E2**). The caller passes `ENGINE_VERSION`; it is never typed here.
 */
export function versionNote(version: string): string {
  return `Package version ${version}`;
}
