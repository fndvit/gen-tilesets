/**
 * The shell's two layouts, and the order its two regions take in the document
 * (improvement plan, Phase 0, block 4; Pol, D-06 A).
 *
 * The editor is two regions: the **sidebar** (the document's bar, the
 * sections, the Randomness footer) and the **preview** (its bar and the
 * picture). In a wide window they are two columns, the sidebar at the left.
 * In a narrow one they are **stacked**, and the picture comes first: on a
 * phone it is pinned at the top and the controls scroll beneath it, so a
 * change is seen as it is made. Before this block the sidebar came first
 * there, and a visitor's first screen on a phone was a form.
 *
 * ## Why the order is in the document, not in CSS
 *
 * Keyboard order must be reading order at every width (WCAG 2.4.3, and 1.3.2
 * for a screen reader). Reading order is sidebar then preview in two columns,
 * and preview then sidebar stacked, and no one document order is both. So the
 * regions change places **in the document** when the layout changes:
 * `App.svelte` draws them through a keyed `{#each}` over `regionOrder`, which
 * moves the two nodes and keeps everything in them (open sections, a draft,
 * the picture).
 *
 * Rejected:
 * - CSS `order`, or pinning the preview with `position`, over one fixed
 *   document order. Tab then runs through the controls before the bar drawn
 *   above them on a phone, or through the preview before the sidebar at its
 *   left on a desktop.
 * - The preview first in the document at every width: right on a phone, wrong
 *   at 1440, where the sidebar is read first.
 * - CSS `reading-flow`, which would do it with no script: Chromium only.
 *
 * What the move costs: when a window crosses the breakpoint (a phone turned
 * on its side, a zoom), the region that moves loses its keyboard focus and
 * its scroll position. Nothing else: the layout changes whole at that moment
 * anyway.
 *
 * ## Not while a dialog is open
 *
 * A modal `<dialog>` whose ancestor is moved leaves the top layer: it stays
 * on the page with its `open` attribute, but it is no longer modal, it is
 * drawn under whatever follows it, and Esc no longer closes it. The Tile
 * gallery and the export windows live in the sidebar, so a window resized
 * across the breakpoint with one open did exactly that (seen in block 4's
 * probe, with the gallery). So the order **waits**: while a modal dialog is
 * open inside the shell, it stays as it is, and it follows the layout when
 * the dialog closes (`stackedNext`). Nothing is lost by waiting. The styles
 * lay the regions out for the new width at once, and the order is only for
 * the keyboard, which the dialog holds until it closes.
 *
 * Pure, so `shell.test.ts` can import it. The rune that follows the query is
 * `shell.svelte.ts`.
 */

/**
 * The window is narrow: the regions stack. The same condition, letter for
 * letter, as the media query in `App.svelte`'s styles, which lays the two out;
 * `shell.test.ts` reads that file and holds the two together. Width only: a
 * narrow window too short to pin the picture still stacks, picture first (it
 * is `App.svelte`'s styles that decide between pinning and a page that
 * scrolls).
 */
export const STACKED_QUERY = "(max-width: 40rem)";

export type Region = "sidebar" | "preview";

const COLUMNS: readonly Region[] = ["sidebar", "preview"];
const STACKED: readonly Region[] = ["preview", "sidebar"];

/**
 * The regions in document order, which is reading order and so Tab order.
 * One of two constant lists, so a caller that reads it again gets the same
 * array and a keyed `{#each}` has nothing to do until the layout changes.
 */
export function regionOrder(stacked: boolean): readonly Region[] {
  return stacked ? STACKED : COLUMNS;
}

/**
 * Whether the document is in stacked order after this moment: what the query
 * says (`matches`), unless a modal dialog is open inside the shell
 * (`modalOpen`), when it stays as it is (see "Not while a dialog is open").
 * `shell.svelte.ts` asks again when the dialog closes.
 */
export function stackedNext(stacked: boolean, matches: boolean, modalOpen: boolean): boolean {
  return modalOpen ? stacked : matches;
}
