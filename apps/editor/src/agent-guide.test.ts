/**
 * The docs' page for coding agents (`apps/docs/src/content/docs/guides/agents.md`),
 * held to the package it describes.
 *
 * The post-export window's prompt (`agentPrompt`, `export-next.ts`) sends an
 * agent to that page and nowhere else, and an agent writes what it reads. A
 * page for agents cannot be run by a test, so this checks the facts a wrong
 * page would get wrong first: every address it imports from is one the package
 * serves, and every name it imports is one that entry exports.
 *
 * It is in the editor's tests because the editor is what sends the agent
 * there, and because these tests can import the package's source.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as core from "@vit-foundation/gen-tilesets";
import * as render from "@vit-foundation/gen-tilesets/render";
import { PACKAGE_NAME } from "./export-next.js";

const page = readFileSync(new URL("../../docs/src/content/docs/guides/agents.md", import.meta.url), "utf8");
const pkg = JSON.parse(readFileSync(new URL("../../../packages/tileset/package.json", import.meta.url), "utf8"));

/** `import <what> from "<address>"`, for every address that names the package, bare or on the CDN. */
const imports = [...page.matchAll(/import\s+([^;]+?)\s+from\s+"([^"]+)"/g)]
  .map((m) => ({ what: m[1]!, address: m[2]! }))
  .filter((i) => i.address.includes(PACKAGE_NAME));

/** The export-map key an address asks for: `"."`, `"./render"`, `"./Tileset.svelte"`. */
function entryOf(address: string): string {
  const after = address.slice(address.indexOf(PACKAGE_NAME) + PACKAGE_NAME.length);
  // A CDN address carries the version: `@0.13.0/render`.
  const path = after.replace(/^@[^/]+/, "");
  return path === "" ? "." : `.${path}`;
}

/** The names inside `{ a, b as c, type D }`; a default import has none. */
function namesOf(what: string): string[] {
  const braces = /\{([^}]*)\}/.exec(what)?.[1];
  if (braces === undefined) return [];
  return braces
    .split(",")
    .map((name) => name.trim())
    .filter((name) => name !== "" && !name.startsWith("type "))
    .map((name) => name.split(/\s+as\s+/)[0]!);
}

describe("the page for agents", () => {
  it("imports from the package, in more than one way, so the checks below check something", () => {
    expect(new Set(imports.map((i) => entryOf(i.address)))).toEqual(new Set([".", "./render", "./Tileset.svelte"]));
  });

  it("imports only from addresses the package serves, in the workspace and in the tarball", () => {
    for (const { address } of imports) {
      const entry = entryOf(address);
      expect(Object.keys(pkg.exports), address).toContain(entry);
      expect(Object.keys(pkg.publishConfig.exports), address).toContain(entry);
    }
  });

  it("imports only names that entry exports", () => {
    const entries: Record<string, Record<string, unknown>> = { ".": core, "./render": render };
    for (const { what, address } of imports) {
      const exported = entries[entryOf(address)];
      // `./Tileset.svelte` is a default import of a component: it has no names to check.
      if (exported === undefined) continue;
      for (const name of namesOf(what)) expect(exported[name], `${name} from ${address}`).toBeDefined();
    }
  });

  it("names the option it tells the agent to pass for a missing image", () => {
    // A key of `TilesetOptions`, which is a type: held to the source text of `options.ts`.
    const options = readFileSync(new URL("../../../packages/tileset/src/render/options.ts", import.meta.url), "utf8");
    expect(page).toContain("options.onAssetError");
    expect(options).toMatch(/^\s+onAssetError\??:/m);
  });

  it("gives the install command without a version of its own: the user's prompt names it", () => {
    expect(page).toContain(`npm install --save-exact ${PACKAGE_NAME}@<version>`);
  });

  // **Written ahead of the code, on purpose** (Pol, 2027-01-02; the plan's decision 15). The page
  // says a design with Reseed on load draws a different picture on each load, and tells the agent
  // to pass no `loadSalt`. Today `resolveOptions` defaults `loadSalt` to `0`, so such a site
  // shows one picture. B-040 (Phase 1) makes `loadSalt: "auto"` the default. When it does, this
  // becomes a real test: the default in `packages/tileset/src/render/options.ts` is `"auto"`.
  // The note is here and not on the page, because an agent that fetches the page would read it.
  it.todo("B-040: the renderer reseeds a flagged design on each load, as the page already says");
});
