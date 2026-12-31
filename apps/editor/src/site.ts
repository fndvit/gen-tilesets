/**
 * Where the built editor lives on the web, for the addresses in `index.html`
 * that have to be absolute (improvement plan, Phase 0, block 1).
 *
 * A link preview (Slack, a social post) reads `og:image` and `og:url` without
 * a page to resolve them against, so a relative address shows no picture. The
 * origin is therefore filled in **at build time**, by the plugin in
 * `vite.config.ts`, from what the host says about the deployment.
 *
 * ## Why it is not one hard-coded address
 *
 * The work is looked at on Vercel preview deployments and reaches production
 * once, at the end (the plan's decision 12). With the production address
 * written into the page, a preview's link would point at a picture production
 * does not have yet, and the check "a shared link shows a picture" could not be
 * made before the merge it is meant to allow. It would also need a hand edit
 * the day a domain is added; `VERCEL_PROJECT_PRODUCTION_URL` follows that by
 * itself.
 *
 * **No imports**, on purpose: `vite.config.ts` loads this file in Node before
 * any plugin exists, and the tests load it without the Svelte transform.
 */

/** The production address, used when the build is not Vercel's (a local `vite build`). */
export const PRODUCTION_ORIGIN = "https://gen-tilesets-editor.vercel.app";

/**
 * What stands for the origin in `index.html`. Vite leaves `%NAME%` alone when
 * no environment variable has that name, so the page reaches the plugin intact.
 */
export const ORIGIN_PLACEHOLDER = "%SITE_ORIGIN%";

/** The variables Vercel sets for a build. Each is a host name with no scheme. */
export interface DeployEnv {
  VERCEL_ENV?: string | undefined;
  /** The project's production domain: a custom one if there is one. Set in every environment. */
  VERCEL_PROJECT_PRODUCTION_URL?: string | undefined;
  /** The branch's stable alias. Set for a preview. */
  VERCEL_BRANCH_URL?: string | undefined;
  /** This one deployment's own address. */
  VERCEL_URL?: string | undefined;
}

/**
 * The origin the built page is served from: scheme and host, no trailing slash.
 *
 * - Production: the project's production domain.
 * - Preview: the branch alias, so a link to the branch keeps showing the
 *   branch's latest picture; else the deployment's own address.
 * - Anything else (a local build, or a host that is not Vercel): `PRODUCTION_ORIGIN`.
 *
 * An empty variable counts as absent. Vercel leaves them empty, not unset,
 * when "expose system environment variables" is off.
 */
export function siteOrigin(env: DeployEnv): string {
  const host = (value: string | undefined): string | null => {
    const trimmed = value?.trim() ?? "";
    return trimmed === "" ? null : trimmed;
  };
  const chosen =
    env.VERCEL_ENV === "production"
      ? host(env.VERCEL_PROJECT_PRODUCTION_URL)
      : env.VERCEL_ENV === "preview"
        ? (host(env.VERCEL_BRANCH_URL) ?? host(env.VERCEL_URL))
        : null;
  return chosen === null ? PRODUCTION_ORIGIN : `https://${chosen}`;
}

/**
 * `html` with every `ORIGIN_PLACEHOLDER` replaced by `origin`.
 *
 * Throws when the page has no placeholder. Failure is loud (`CLAUDE.md`): an
 * edit to `index.html` that drops the placeholder would otherwise build a page
 * whose link preview quietly has no picture, and nothing else would notice.
 */
export function withOrigin(html: string, origin: string): string {
  if (!html.includes(ORIGIN_PLACEHOLDER)) {
    throw new Error(
      `index.html has no ${ORIGIN_PLACEHOLDER}: the link-preview tags (og:url, og:image) need it to be absolute.`,
    );
  }
  return html.replaceAll(ORIGIN_PLACEHOLDER, origin);
}
