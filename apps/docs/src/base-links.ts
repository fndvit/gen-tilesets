/**
 * Puts the site's base path in front of every root-absolute link a page was written with.
 *
 * The site is served under `/docs` (improvement plan, Phase 0, block 2; Pol, D-04 A), and the
 * pages link to each other as `/guides/getting-started/`: about 1,470 such links in 284 files.
 * Astro adds the base to the links it writes itself (the sidebar, the stylesheets) and leaves a
 * link in content as written, so every one of them would have pointed outside the site.
 *
 * It works on the rendered HTML, from `middleware.ts`, so it is the same for `.md`, `.mdx`, the
 * pages TypeDoc generates, and the dev server.
 *
 * Rejected:
 * - **Rewriting the links in the pages.** It touches every contributor page, each link is wrong
 *   again the day the base changes (Phase 2 moves the site), and nothing stops the next page
 *   from being written the old way. As it is, a page says where a thing is *in the docs*, and
 *   where the docs are is said once, in `astro.config.mjs`.
 * - **A Markdown plugin** (`markdown.rehypePlugins`). Astro 7's default Markdown processor does
 *   not run those: they need `@astrojs/markdown-remark` installed and switch every page to the
 *   older processor. A plugin would also miss a link written as a tag in an `.mdx` page.
 *
 * A link this misses stays root-absolute and is caught by `scripts/links.ts`, which fails the
 * build on any internal link outside the base. A link it should have left alone is not caught
 * there; `scripts/base-links.test.mjs`, at the repository's root, holds both (the docs app has
 * no test runner, and the root `pnpm test` runs `node --test`).
 */

/** `url` under `base` (`"/docs"`, no trailing slash) when it is a root-absolute path; else as it is. */
export function withBase(base: string, url: string): string {
  if (!url.startsWith("/") || url.startsWith("//")) return url;
  // Already there: a link Astro or Starlight wrote with the base in it.
  if (url === base || url.startsWith(`${base}/`) || url.startsWith(`${base}#`)) return url;
  return `${base}${url}`;
}

// Links and pictures only: those are what content writes. Only inside a real tag: a code
// sample's `<a href="/…">` is text, with its `<` written as `&lt;`.
const TAG = /<(?:a|img)\s[^>]*>/gi;
const ADDRESS = /(\s(?:href|src)=")([^"]*)(")/g;

/** `html` with the base in front of every root-absolute `href` and `src` of its links and pictures. */
export function rebaseHtml(base: string, html: string): string {
  if (base === "") return html;
  return html.replace(TAG, (tag) =>
    tag.replace(ADDRESS, (_all, before: string, url: string, after: string) => `${before}${withBase(base, url)}${after}`),
  );
}
