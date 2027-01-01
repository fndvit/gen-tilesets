/**
 * "Your tileset is downloading" — what to do with `tileset.zip` once Export has
 * written it (batch 03, T-08, B-030). `SidebarTopBar` opens the window after a
 * zip export succeeds; this module holds what it says that may change, and the
 * "Don't show again" flag, so both are tested without a component. The
 * addresses the window uses are in `links.ts`, with the editor's others.
 *
 * ## A prompt, not code (Pol, 2027-01-01; the plan's decision 14)
 *
 * The window used to show `npm install …` and a link: nothing in it put a tile
 * on a page (improvement plan, finding 3). Phase 0's brief asked for two tabs
 * of paste-ready code, plain HTML and Svelte. Pol chose a prompt for a coding
 * agent instead, and asked that it be short and send the agent to a page of
 * the docs that explains the rest (`guides/agents.md`).
 *
 * Why a prompt: a fixed snippet fits one setup, and two tabs already left out
 * React, Vue and a plain Vite app, where an agent fits the code to the project
 * it is in. Why short: the page can be corrected without anyone exporting
 * again, and a long prompt is a second copy of the guide to keep true.
 *
 * What it costs: a prompt cannot be run by a test the way a pasted page can,
 * and it is worth nothing to an agent that cannot open the page. So the prompt
 * tells the agent to say so before writing code, since no agent knows this
 * package and one that guesses writes an API that does not exist. The code
 * itself is in the guides, which the window links for someone writing it by
 * hand.
 *
 * ## Shown every time until "Don't show again" (Pol, D-06 B)
 *
 * Someone exporting over and over while they iterate should not have to close
 * it each time forever, but it should not vanish before they chose to stop it.
 * Rejected: only the first export (C), which hides the steps from someone who
 * dismissed them before they were ready to use the file.
 *
 * The flag is kept the way the tour's seen flag is (`seenStore` in `tour.ts`):
 * one namespaced `localStorage` key, every access behind try/catch. A blocked
 * store reads as "not hidden", so the window keeps showing; that is the safe
 * side, since it never stops an export.
 */

import { PRODUCT_NAME } from "./links.js";

/** The package the prompt names. `export-next.test.ts` holds it to `packages/tileset/package.json`. */
export const PACKAGE_NAME = "@vit-foundation/gen-tilesets";

export interface PromptFacts {
  /**
   * The package version to pin: `ENGINE_VERSION`, the one this editor draws
   * with and stamps into the export (Invariant **E2**). Passed in, never typed
   * here. Exact, because a `0.x` minor may change the picture.
   */
  version: string;
  /** The full address of the page for agents: `onOrigin(AGENT_GUIDE_URL, …)` in `links.ts`. */
  guide: string;
}

/**
 * The text the window shows and copies, for the user to give a coding agent.
 *
 * Each paragraph is one line: it is pasted into a chat box, which wraps it, and
 * a line break inside a sentence would be pasted as one.
 */
export function agentPrompt({ version, guide }: PromptFacts): string {
  return [
    `Add my ${PRODUCT_NAME} tile pattern to this project.`,
    `I exported it from the ${PRODUCT_NAME} editor as tileset.zip, which holds tileset.json and a tiles/ folder. ` +
      `Read ${guide} first and follow it. If you cannot open that page, tell me before you write any code. ` +
      `Use the npm package ${PACKAGE_NAME} at exactly version ${version}.`,
  ].join("\n\n");
}

/** Namespaced like `tour.ts`'s `SEEN_KEY`: a `localStorage` key is shared by the whole origin. */
export const HIDE_KEY = "gen-tilesets.editor.exportNextHidden";

export interface HideStore {
  /** True once "Don't show again" was pressed in this browser. False when storage is blocked. */
  get(): boolean;
  /** Records it. Silent when storage is blocked: the window shows again next export. */
  set(): void;
}

/**
 * The flag. `storage` is a function so that even reaching `localStorage`,
 * which itself can throw, is inside the try.
 */
export function hideStore(storage: () => Pick<Storage, "getItem" | "setItem"> = () => globalThis.localStorage): HideStore {
  return {
    get() {
      try {
        return storage().getItem(HIDE_KEY) === "1";
      } catch {
        return false;
      }
    },
    set() {
      try {
        storage().setItem(HIDE_KEY, "1");
      } catch {
        // Nothing to do: the window shows again on the next export.
      }
    },
  };
}

/** What the copy button says: before, after a copy, or after a refused one. */
export type CopyState = "idle" | "copied" | "failed";

export const COPY_LABELS: Record<CopyState, string> = {
  // Says what it copies: the window also holds links, and "Copy" alone could mean either.
  idle: "Copy prompt",
  copied: "Copied",
  // The prompt stays on screen as selectable text, so the fallback is to select it.
  failed: "Couldn't copy",
};

/**
 * Copies `text`. Resolves to what the button should say; never rejects. The
 * Clipboard API is missing outside a secure context and rejects when the page
 * lacks permission, and neither may break the window.
 */
export async function copyText(
  text: string,
  clipboard: () => Pick<Clipboard, "writeText"> | undefined = () => globalThis.navigator?.clipboard,
): Promise<CopyState> {
  try {
    const target = clipboard();
    if (target === undefined) return "failed";
    await target.writeText(text);
    return "copied";
  } catch {
    return "failed";
  }
}
