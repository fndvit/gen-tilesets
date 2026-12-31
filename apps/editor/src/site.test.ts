import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PRODUCT_NAME } from "./links.js";
import { ORIGIN_PLACEHOLDER, PRODUCTION_ORIGIN, siteOrigin, withOrigin } from "./site.js";

describe("siteOrigin", () => {
  it("is the production address when the build is not Vercel's", () => {
    expect(siteOrigin({})).toBe(PRODUCTION_ORIGIN);
    expect(siteOrigin({ VERCEL_ENV: "development", VERCEL_URL: "x.vercel.app" })).toBe(PRODUCTION_ORIGIN);
  });

  it("is the project's production domain in production, so a custom domain needs no edit", () => {
    expect(
      siteOrigin({ VERCEL_ENV: "production", VERCEL_PROJECT_PRODUCTION_URL: "tilefall.example", VERCEL_URL: "p-abc.vercel.app" }),
    ).toBe("https://tilefall.example");
  });

  it("is the branch's alias on a preview, else the deployment's own address", () => {
    expect(
      siteOrigin({
        VERCEL_ENV: "preview",
        VERCEL_BRANCH_URL: "p-git-branch.vercel.app",
        VERCEL_URL: "p-abc.vercel.app",
        VERCEL_PROJECT_PRODUCTION_URL: "p.vercel.app",
      }),
    ).toBe("https://p-git-branch.vercel.app");
    expect(siteOrigin({ VERCEL_ENV: "preview", VERCEL_URL: "p-abc.vercel.app" })).toBe("https://p-abc.vercel.app");
  });

  it("reads an empty variable as absent", () => {
    expect(siteOrigin({ VERCEL_ENV: "production", VERCEL_PROJECT_PRODUCTION_URL: "" })).toBe(PRODUCTION_ORIGIN);
    expect(siteOrigin({ VERCEL_ENV: "preview", VERCEL_BRANCH_URL: " ", VERCEL_URL: "" })).toBe(PRODUCTION_ORIGIN);
  });

  it("never ends in a slash, since the page writes the path after it", () => {
    for (const env of [{}, { VERCEL_ENV: "preview", VERCEL_URL: "p-abc.vercel.app" }]) {
      expect(siteOrigin(env).endsWith("/")).toBe(false);
    }
  });
});

describe("withOrigin", () => {
  it("fills every placeholder", () => {
    const html = `<meta content="${ORIGIN_PLACEHOLDER}/"><meta content="${ORIGIN_PLACEHOLDER}/og.png">`;
    expect(withOrigin(html, "https://a.example")).toBe('<meta content="https://a.example/"><meta content="https://a.example/og.png">');
  });

  it("throws on a page with no placeholder, and never builds one silently", () => {
    expect(() => withOrigin("<title>x</title>", "https://a.example")).toThrow(/SITE_ORIGIN/);
  });
});

/**
 * The page head itself: `index.html` through the same function the build
 * uses. This is the brief's "a scripted check, not a reading" of the tags.
 */
describe("index.html", () => {
  const source = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const origin = "https://preview.example";
  const html = withOrigin(source, origin);
  // Comments describe the tags and may quote them; only real tags count.
  const live = html.replace(/<!--[\s\S]*?-->/g, "");

  /** The `content` of the one `<meta>` whose `name` or `property` is `key`. */
  function meta(key: string): string {
    const tags = [...live.matchAll(/<meta\b[^>]*>/g)]
      .map((m) => m[0])
      .filter((tag) => new RegExp(`\\b(?:name|property)="${key}"`).test(tag));
    expect(tags, key).toHaveLength(1);
    const content = /\bcontent="([^"]*)"/.exec(tags[0]!)?.[1];
    expect(content, key).toBeDefined();
    return content!;
  }

  /** The `href` of each `<link>` whose `rel` is `rel`. */
  function links(rel: string): string[] {
    return [...live.matchAll(/<link\b[^>]*>/g)]
      .map((m) => m[0])
      .filter((tag) => tag.includes(`rel="${rel}"`))
      .map((tag) => /\bhref="([^"]*)"/.exec(tag)?.[1] ?? "");
  }

  const inPublic = (path: string) => new URL(`../public${path}`, import.meta.url);

  it("titles the tab with the product's name alone", () => {
    const title = /<title>([^<]*)<\/title>/.exec(live)?.[1] ?? "";
    expect(title).toBe(PRODUCT_NAME);
    expect(meta("og:site_name")).toBe(PRODUCT_NAME);
  });

  it("titles the link preview with the name and a sentence, short enough not to be cut", () => {
    // Not the tab's title: a preview prints `og:site_name` above this, so the bare name would repeat.
    const title = meta("og:title");
    expect(title.startsWith(`${PRODUCT_NAME}: `)).toBe(true);
    expect(title.length).toBeGreaterThan(`${PRODUCT_NAME}: `.length);
    expect(title.length).toBeLessThanOrEqual(60);
  });

  it("says one thing in the description and in the link preview, short enough not to be cut", () => {
    const description = meta("description");
    expect(description.length).toBeGreaterThan(50);
    expect(description.length).toBeLessThanOrEqual(160);
    expect(meta("og:description")).toBe(description);
  });

  it("promises nothing the product cannot do yet", () => {
    // "One tag" is Phase 1's web component. Until it ships, this page must not say it.
    expect(live).not.toMatch(/one tag|paste/i);
  });

  it("gives the link preview absolute addresses on the deployment's own origin", () => {
    expect(meta("og:url")).toBe(`${origin}/`);
    expect(meta("og:image")).toBe(`${origin}/og.png`);
    expect(meta("og:type")).toBe("website");
    expect(meta("twitter:card")).toBe("summary_large_image");
    expect(meta("og:image:alt").length).toBeGreaterThan(20);
    expect(html).not.toContain(ORIGIN_PLACEHOLDER);
  });

  it("names pictures that exist, and states the link picture's real size", () => {
    const png = readFileSync(inPublic("/og.png"));
    // A PNG's IHDR: width and height as big-endian uint32 at bytes 16 and 20.
    expect(png.subarray(1, 4).toString("latin1")).toBe("PNG");
    expect(String(png.readUInt32BE(16))).toBe(meta("og:image:width"));
    expect(String(png.readUInt32BE(20))).toBe(meta("og:image:height"));
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);

    const icons = [...links("icon"), ...links("apple-touch-icon")];
    expect(icons).toHaveLength(3);
    for (const href of icons) expect(existsSync(inPublic(href)), href).toBe(true);
  });

  it("carries a theme colour", () => {
    expect(meta("theme-color")).toMatch(/^#[0-9a-f]{6}$/);
  });
});
