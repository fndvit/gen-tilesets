// Run with `node --test scripts/` (the root `pnpm test` does).
//
// What the user docs say about a CDN address, held to the package.
//
// A page that loads the package from a CDN has to name a version: without one the address means
// "the latest", and a 0.x minor may change the picture under a site that changed nothing. In the
// editor that number comes from `__ENGINE_VERSION__` (Invariant E2). A README and a guide are
// Markdown with no build step, so the number is typed there, and these tests are what keeps it
// from being a second source of truth: **a version bump fails here until the docs name it.**
//
// Rejected: a placeholder filled in by the docs build. It would cover the guides and not the two
// READMEs, which GitHub and npm show as they are, and the script that runs the guides' page
// (`apps/demo/scripts/newcomer/no-build.mjs`) would then run a text nobody reads.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const read = (path) => readFileSync(join(root, path), "utf8");

const pkg = JSON.parse(read("packages/tileset/package.json"));
const GUIDES = "apps/docs/src/content/docs/guides";
const READMES = ["README.md", "packages/tileset/README.md"];
const docs = [...READMES, ...readdirSync(join(root, GUIDES)).map((name) => `${GUIDES}/${name}`)];

/** Every version a text pins the package to, as written. */
const pins = (text) =>
  [...text.matchAll(new RegExp(`${pkg.name.replace("/", "\\/")}@([0-9A-Za-z.+-]+?)(?=[/"'\`\\s)]|$)`, "gm"))].map(
    (m) => m[1],
  );

test("every CDN address in the user docs pins the version in package.json", () => {
  for (const path of docs) {
    for (const version of pins(read(path))) {
      assert.equal(version, pkg.version, `${path} pins ${pkg.name}@${version}; package.json is at ${pkg.version}`);
    }
  }
});

test("the pages that are meant to pin a version do, so the test above checks something", () => {
  for (const path of [...READMES, `${GUIDES}/getting-started.md`, `${GUIDES}/decorations.md`]) {
    assert.ok(pins(read(path)).length >= 2, `${path} should name the core and the render address`);
  }
});

/** The one block of `text` fenced with `info`, without its fence. */
function block(text, info, path) {
  const found = [...text.matchAll(new RegExp(`^\`\`\`${info}\\n([\\s\\S]*?)\\n\`\`\`$`, "gm"))];
  assert.equal(found.length, 1, `${path} should have exactly one block fenced as ${info}`);
  return found[0][1];
}

test("both READMEs show the page the getting-started guide shows, which is the one that is run", () => {
  const guide = `${GUIDES}/getting-started.md`;
  const page = block(read(guide), 'html title="index\\.html"', guide);
  for (const path of READMES) {
    assert.equal(block(read(path), "html", path), page, `${path}'s no-build page differs from the guide's`);
  }
});
