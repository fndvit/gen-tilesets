import { describe, expect, it } from "vitest";
import { ENGINE_VERSION } from "./document.js";
import { GETTING_STARTED_URL } from "./export-next.js";
import { HELP_LINKS, PRODUCT_NAME, versionNote } from "./links.js";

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

  it("gives every link an absolute https address", () => {
    for (const link of HELP_LINKS) {
      const url = new URL(link.href);
      expect(url.protocol, link.label).toBe("https:");
      expect(url.href, link.label).toBe(link.href);
    }
  });

  it("sends Docs where the post-export window sends its guide link, so one edit moves both", () => {
    expect(HELP_LINKS.find((l) => l.label === "Docs")?.href).toBe(GETTING_STARTED_URL);
  });

  it("sends GitHub and npm to their own sites", () => {
    const host = (label: string) => new URL(HELP_LINKS.find((l) => l.label === label)!.href).host;
    expect(host("GitHub")).toBe("github.com");
    expect(host("npm")).toBe("www.npmjs.com");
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
