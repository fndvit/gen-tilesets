// Run with `node --test scripts/` (the root `pnpm test` does).
//
// `apps/docs/src/base-links.ts`: the function that puts `/docs` in front of the links the docs'
// pages were written with. It rewrites the HTML of every page, so it is tested here.
//
// The docs build's link check (`apps/docs/scripts/links.ts`) catches a link this function
// *misses*: it stays outside the base. It does not catch a link this function should have left
// alone, and it only runs in a build. These tests hold both directions, without one.
//
// It lives here and not beside the file because the docs app has no test runner, and the root
// already runs `node --test`. Node strips the types of the `.ts` it imports (22.18 or later), as
// it does for the docs' `scripts/coverage.ts` and `scripts/links.ts`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { rebaseHtml, withBase } from "../apps/docs/src/base-links.ts";

const BASE = "/docs";

test("withBase puts the base in front of a root-absolute path", () => {
  assert.equal(withBase(BASE, "/guides/getting-started/"), "/docs/guides/getting-started/");
  assert.equal(withBase(BASE, "/guides/getting-started/#no-build-step"), "/docs/guides/getting-started/#no-build-step");
  assert.equal(withBase(BASE, "/"), "/docs/");
});

test("withBase leaves an address that is already under the base", () => {
  for (const url of ["/docs", "/docs/", "/docs/guides/options/", "/docs#top"]) {
    assert.equal(withBase(BASE, url), url);
  }
});

test("withBase does not take a path that only starts with the base's letters for one under it", () => {
  assert.equal(withBase(BASE, "/docs-old/page/"), "/docs/docs-old/page/");
});

test("withBase leaves everything that is not a root-absolute path", () => {
  for (const url of ["//cdn.example/x.js", "https://example.com/", "../", "guides/options/", "#place", "mailto:a@example.com", ""]) {
    assert.equal(withBase(BASE, url), url);
  }
});

test("rebaseHtml rewrites the href of a link and the src of a picture", () => {
  assert.equal(
    rebaseHtml(BASE, '<p><a href="/guides/options/#substrates">Options</a> <img src="/tiles/a.svg" alt=""></p>'),
    '<p><a href="/docs/guides/options/#substrates">Options</a> <img src="/docs/tiles/a.svg" alt=""></p>',
  );
});

test("rebaseHtml touches no other attribute and no other tag", () => {
  const html =
    '<link rel="stylesheet" href="/_astro/a.css"><script src="/_astro/a.js"></script>' +
    '<a class="/x/" title="/guides/" href="https://example.com/">out</a>';
  assert.equal(rebaseHtml(BASE, html), html);
});

test("rebaseHtml leaves a code sample alone: its tag is text, written with &lt;", () => {
  const html = '<pre><code>&lt;a href="/guides/options/"&gt;Options&lt;/a&gt;</code></pre>';
  assert.equal(rebaseHtml(BASE, html), html);
});

test("rebaseHtml changes nothing the second time", () => {
  const once = rebaseHtml(BASE, '<a href="/guides/options/">Options</a><a href="/">Home</a>');
  assert.equal(rebaseHtml(BASE, once), once);
});

test("rebaseHtml with no base returns the page as it is", () => {
  const html = '<a href="/guides/options/">Options</a>';
  assert.equal(rebaseHtml("", html), html);
});
