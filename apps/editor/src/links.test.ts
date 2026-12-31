import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ENGINE_VERSION } from "./document.js";
import { DOCS_URL, GETTING_STARTED_URL, HELP_LINKS, PRODUCT_NAME, versionNote } from "./links.js";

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
    for (const address of [DOCS_URL, GETTING_STARTED_URL]) {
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
});

describe("versionNote", () => {
  it("says which package version the editor draws with", () => {
    expect(versionNote("0.13.0")).toBe("Package version 0.13.0");
  });

  it("is given the engine's version, which is a real one (E2)", () => {
    expect(versionNote(ENGINE_VERSION)).toMatch(/^Package version \d+\.\d+\.\d+/);
  });
});
