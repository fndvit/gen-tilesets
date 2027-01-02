/**
 * `shell.ts`: the order of the shell's two regions, and that the query it
 * gives the script is the one the styles lay out by.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { regionOrder, STACKED_QUERY, stackedNext } from "./shell.js";

describe("regionOrder", () => {
  it("is sidebar then preview in two columns: left to right", () => {
    expect(regionOrder(false)).toEqual(["sidebar", "preview"]);
  });

  it("is preview then sidebar stacked: the picture is on top", () => {
    expect(regionOrder(true)).toEqual(["preview", "sidebar"]);
  });

  it("gives the same list each time, so a keyed each moves nothing until the layout changes", () => {
    expect(regionOrder(true)).toBe(regionOrder(true));
    expect(regionOrder(false)).toBe(regionOrder(false));
  });

  it("names each region once, whichever the layout", () => {
    for (const stacked of [true, false]) expect([...regionOrder(stacked)].sort()).toEqual(["preview", "sidebar"]);
  });
});

describe("STACKED_QUERY", () => {
  const app = readFileSync(new URL("./App.svelte", import.meta.url), "utf8");

  it("is the media query App.svelte stacks its regions by", () => {
    // The document order follows this query and the layout follows that one.
    // If they ever differ, some width draws the picture on top and tabs to it last.
    expect(app).toContain(`@media ${STACKED_QUERY} {`);
  });

  it("is the first half of the query that pins the picture", () => {
    expect(app).toContain(`@media ${STACKED_QUERY} and (min-height:`);
  });
});

describe("stackedNext", () => {
  it("follows the query when no dialog is open", () => {
    expect(stackedNext(false, true, false)).toBe(true);
    expect(stackedNext(true, false, false)).toBe(false);
    expect(stackedNext(true, true, false)).toBe(true);
  });

  it("stays as it is while a modal dialog is open, whichever way the window went", () => {
    expect(stackedNext(false, true, true)).toBe(false);
    expect(stackedNext(true, false, true)).toBe(true);
  });

  it("follows once the dialog has closed", () => {
    const waiting = stackedNext(false, true, true);
    expect(stackedNext(waiting, true, false)).toBe(true);
  });
});
