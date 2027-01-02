/**
 * Whether the shell's document is in stacked order right now: `shell.ts`'s
 * query, followed, except while a modal dialog is open (`stackedNext`).
 *
 * A rune of its own because three places read it that are not nested in one
 * another: `App.svelte` (the order of its regions, and where the Randomness
 * footer is drawn), and `lib/Tour.svelte` (a stacked build step cuts out the
 * picture alone, `tour-layout.ts` `cutsAlone`).
 *
 * **Three things make it look again:** the query changing; a dialog closing,
 * which is when an order that waited can follow; and any resize, so an order
 * that waited on a dialog taken out of the page without a `close` event is
 * not left behind for good. A dialog's `close` does not bubble, so it is
 * caught on the way down (`capture`).
 *
 * The listeners are added once and never removed: the module lives as long as
 * the page. Where there is no `matchMedia` (a test that imports a module
 * which imports this one) it reads as two columns and never changes.
 *
 * A module holding a rune, with no logic worth a unit test; the logic is
 * `regionOrder` and `stackedNext` in `shell.ts`, which are tested.
 */
import { STACKED_QUERY, stackedNext } from "./shell.js";

const query = typeof matchMedia === "function" ? matchMedia(STACKED_QUERY) : null;

let stacked = $state(query?.matches ?? false);

/** Only the shell's own dialogs: the tour's, and the two `App.svelte` draws beside `<main>`, are not moved. */
function modalOpen(): boolean {
  return document.querySelector("main dialog:modal") !== null;
}

function follow(): void {
  if (query === null) return;
  stacked = stackedNext(stacked, query.matches, modalOpen());
}

if (query !== null) {
  query.addEventListener("change", follow);
  window.addEventListener("close", follow, true);
  window.addEventListener("resize", follow);
}

export const shell = {
  /** The window is narrow: the preview comes first and the sidebar under it. */
  get stacked(): boolean {
    return stacked;
  },
};
