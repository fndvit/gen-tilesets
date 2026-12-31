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
import { GETTING_STARTED_URL } from "./export-next.js";

/**
 * The product's name. **Only the product's**: the package is still
 * `@vit-foundation/gen-tilesets` until the rename block, and code terms
 * (`Tileset`, `TileState`, `TileAsset`) never change (`CLAUDE.md`).
 */
export const PRODUCT_NAME = "Tilefall";

export interface HelpLink {
  /** The menu item's words. Unique: `Menu` keys its items by label. */
  label: string;
  /** Absolute, so it opens the same page from a preview deployment and from production. */
  href: string;
}

/**
 * The Help menu's links, in the order a newcomer needs them: how to use it,
 * the source, the package.
 *
 * **Docs is the getting-started guide's source on GitHub for now**, the same
 * constant the post-export window links. No docs site is deployed yet; the
 * block that deploys one changes `GETTING_STARTED_URL`, and this follows.
 * Rejected: `/docs/` today, which would be a dead link on every deployment
 * until that block lands.
 *
 * GitHub and npm carry the package's current name. They change with the rename.
 */
export const HELP_LINKS: readonly HelpLink[] = [
  { label: "Docs", href: GETTING_STARTED_URL },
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
