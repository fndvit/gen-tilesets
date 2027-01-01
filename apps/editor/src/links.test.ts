import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ENGINE_VERSION } from "./document.js";
import {
  AGENT_GUIDE_URL,
  DOCS_URL,
  GETTING_STARTED_URL,
  HELP_LINKS,
  NO_BUILD_URL,
  PRODUCT_NAME,
  onOrigin,
  versionNote,
} from "./links.js";

/** A file of the docs site, from the repository's root. */
const docsFile = (path: string) => new URL(`../../docs/${path}`, import.meta.url);

describe("PRODUCT_NAME", () => {
  it("is the product's name, not the package's", () => {
    expect(PRODUCT_NAME).toBe("Tilefall");
  });
});

describe("HELP_LINKS", () => {
  it("lists Docs, GitHub and npm, in that order", () => {
    expect(HELP_LINKS.map((l) => l.label)).toEqual(["Docs", "GitHub", "npm"]);
  });

  it("has a different label on every link, since Menu keys its items by label", () => {
    const labels = HELP_LINKS.map((l) => l.label);
    expect(new Set(labels).size).toBe(labels.length);
    // "Show the tour" is the menu's one other item.
    expect(labels).not.toContain("Show the tour");
  });

  it("gives GitHub and npm an absolute https address", () => {
    for (const link of HELP_LINKS.filter((l) => l.label !== "Docs")) {
      const url = new URL(link.href);
      expect(url.protocol, link.label).toBe("https:");
      expect(url.href, link.label).toBe(link.href);
    }
  });

  it("sends Docs to the docs' front page, on the editor's own site", () => {
    expect(HELP_LINKS.find((l) => l.label === "Docs")?.href).toBe(DOCS_URL);
  });

  it("sends GitHub and npm to their own sites", () => {
    const host = (label: string) => new URL(HELP_LINKS.find((l) => l.label === label)!.href).host;
    expect(host("GitHub")).toBe("github.com");
    expect(host("npm")).toBe("www.npmjs.com");
  });
});

describe("the docs' addresses", () => {
  it("are site-relative, so a preview deployment opens its own docs and not production's", () => {
    for (const address of [DOCS_URL, GETTING_STARTED_URL, AGENT_GUIDE_URL]) {
      expect(address.startsWith("/"), address).toBe(true);
      expect(address.startsWith("//"), address).toBe(false);
      expect(address.endsWith("/"), address).toBe(true);
    }
  });

  it("name the base path the docs site is built with", () => {
    const config = readFileSync(docsFile("astro.config.mjs"), "utf8");
    const base = /^const BASE = "(\/[^"]*)";$/m.exec(config)?.[1];
    expect(base).toBeDefined();
    expect(DOCS_URL).toBe(`${base}/`);
  });

  it("put the guide under the docs, at a page that exists in the repository", () => {
    expect(GETTING_STARTED_URL.startsWith(DOCS_URL)).toBe(true);
    const page = GETTING_STARTED_URL.slice(DOCS_URL.length).replace(/\/$/, "");
    expect(existsSync(docsFile(`src/content/docs/${page}.md`)), page).toBe(true);
  });

  it("put the page for agents under the docs, at a page that exists in the repository", () => {
    expect(AGENT_GUIDE_URL.startsWith(DOCS_URL)).toBe(true);
    const page = AGENT_GUIDE_URL.slice(DOCS_URL.length).replace(/\/$/, "");
    expect(existsSync(docsFile(`src/content/docs/${page}.md`)), page).toBe(true);
  });

  it("send No build step to a heading the getting-started guide has", () => {
    const [page, fragment] = NO_BUILD_URL.split("#");
    expect(page).toBe(GETTING_STARTED_URL);
    const guide = readFileSync(docsFile("src/content/docs/guides/getting-started.md"), "utf8");
    // Starlight's slug for a heading: lower case, spaces to hyphens.
    const slugs = [...guide.matchAll(/^#{2,3} (.+)$/gm)].map((m) => m[1]!.toLowerCase().replace(/[^a-z0-9 -]/g, "").replace(/ /g, "-"));
    expect(slugs).toContain(fragment);
  });
});

describe("onOrigin", () => {
  it("makes a site-relative address a full one on the origin given", () => {
    expect(onOrigin(AGENT_GUIDE_URL, "https://example.test")).toBe("https://example.test/docs/guides/agents/");
    // A preview deployment names its own docs.
    expect(onOrigin(AGENT_GUIDE_URL, "https://preview.example.test/")).toBe(
      "https://preview.example.test/docs/guides/agents/",
    );
  });

  it("keeps a fragment", () => {
    expect(onOrigin(NO_BUILD_URL, "https://example.test")).toBe(
      "https://example.test/docs/guides/getting-started/#no-build-step",
    );
  });
});

describe("versionNote", () => {
  it("says which package version the editor draws with", () => {
    expect(versionNote("0.13.0")).toBe("Package version 0.13.0");
  });

  it("is given the engine's version, which is a real one (E2)", () => {
    expect(versionNote(ENGINE_VERSION)).toMatch(/^Package version \d+\.\d+\.\d+/);
  });
});
