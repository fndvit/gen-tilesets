<!--
  The Placement view's settings, a strip under the preview's top bar
  (decoration sizing §8). Shown only in Placement, so the bar keeps one row.

  ```
  Columns Fill|Count  Max [12]   Anchor ┌─┬─┐   ☑ Sample text   ⧉ Copy code
  Rows    Fill|Count  Count [2]         └─┴─┘
  ```

  **Two kinds of setting, kept apart on purpose.** Fill or Count, and the
  count, are where a host puts a decoration, which the file cannot know (§6):
  view state, never written (**E11**). The max on a fill axis and the anchor
  are properties of the style — the picture's size, the corner it grows from —
  so they are the file's `decoration` defaults, edited through `session.apply`
  and undoable like any edit. The max field commits on Enter or blur, not per
  keystroke, so typing "12" is one undo step and never passes through a
  1-wide picture.

  **A fill axis the file gives no max** shows the preview's fallback
  (`FALLBACK_MAX`) marked "not in file": the preview passes it as the host's
  `max*`, and Copy code writes it (Pol, 2026-11-25). Typing a value, or
  Save to file for the fallback itself, writes it to the file.

  **Copy code opens a popup** (Pol, 2026-11-25) with the markup to read before
  copying it, and the `--tile-size` CSS when a fixed Cell px is chosen
  (`placementCode` says what is left out and why).
-->
<script lang="ts">
  import { ANCHORS, MAX_AXIS, type Anchor } from "@vit-foundation/gen-tilesets";
  import { setDecorationAnchor, setDecorationMax } from "../../document.js";
  import { parseDecorationMax } from "../../fields.js";
  import { session } from "../../session.svelte.js";
  import NumericInput from "../NumericInput.svelte";
  import Button from "../ui/Button.svelte";
  import Checkbox from "../ui/Checkbox.svelte";
  import Popup from "../ui/Popup.svelte";
  import Toggle from "../ui/Toggle.svelte";
  import { rovingIndex } from "../ui/keys.js";
  import { maxField, parseCount, placementCode, spotSeed, type Placement } from "./decorations.js";
  import { preview } from "./view.svelte.js";

  const file = $derived(session.file);
  const anchor = $derived<Anchor>(file.decoration?.anchor ?? "top-left");

  const modes = [
    { value: "fill" as const, label: "Fill" },
    { value: "count" as const, label: "Count" },
  ];

  const axes = [
    { axis: "columns" as const, label: "Columns", key: "maxColumns" as const },
    { axis: "rows" as const, label: "Rows", key: "maxRows" as const },
  ];

  function setAxis(axis: keyof Placement, patch: Partial<Placement[keyof Placement]>): void {
    preview.placement = { ...preview.placement, [axis]: { ...preview.placement[axis], ...patch } };
  }

  const parseMax = (text: string): number | null => parseDecorationMax(text, MAX_AXIS);

  const ANCHOR_LABELS: Record<Anchor, string> = {
    "top-left": "Top left",
    "top-right": "Top right",
    "bottom-left": "Bottom left",
    "bottom-right": "Bottom right",
  };

  let corners: HTMLButtonElement[] = $state([]);

  /**
   * Writes only a change from what the picker shows. A file with no anchor
   * shows the built-in top-left; choosing it again would write the default
   * into the file and push an undo entry that changes no picture.
   */
  function chooseAnchor(a: Anchor): void {
    if (a !== anchor) session.apply(setDecorationAnchor(a));
  }

  /** The radio group pattern over a 2 × 2 grid: arrows move and choose, as `Toggle`'s chips do. */
  function onAnchorKey(event: KeyboardEvent, i: number): void {
    const next = rovingIndex(event.key, i, ANCHORS.length, 2);
    if (next === null) return;
    event.preventDefault();
    chooseAnchor(ANCHORS[next]!);
    corners[next]?.focus();
  }

  let showing = $state(false);
  let copied = $state<"markup" | "css" | null>(null);
  const code = $derived(placementCode(file, preview.placement, spotSeed(0, preview.reroll), preview.placementCell));

  async function copy(which: "markup" | "css", text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      copied = which;
    } catch {
      // The text is on screen, selectable: a refused clipboard (no permission,
      // an insecure context) leaves the author a way to copy it by hand.
      copied = null;
    }
  }
</script>

<div class="strip">
  <div class="axes">
    {#each axes as a (a.axis)}
      {@const axis = preview.placement[a.axis]}
      {@const max = maxField(file, a.axis)}
      <div class="axis">
        <span class="t-label name" aria-hidden="true">{a.label}</span>
        <span class="mode">
          <Toggle
            label="{a.label}: fill the container, or a count of tiles"
            options={modes}
            value={axis.mode}
            onChange={(mode) => setAxis(a.axis, { mode })}
          />
        </span>
        <span class="field">
          {#if axis.mode === "fill"}
            <NumericInput
              label="Max"
              value={max.value}
              parse={parseMax}
              step="1"
              commit="blur"
              hint="The picture's size on this axis, and the most tiles it shows. Saved in the file as the style's default."
              onCommit={(t) => session.apply(setDecorationMax(a.key, t))}
            />
          {:else}
            <NumericInput
              label="Count"
              value={axis.count}
              parse={parseCount}
              step="1"
              onCommit={(t) => {
                const n = parseCount(t);
                if (n !== null) setAxis(a.axis, { count: n });
              }}
            />
          {/if}
        </span>
        {#if axis.mode === "fill" && !max.inFile}
          <!--
            The fallback shown in the field cannot be committed by typing it:
            the field commits only a value that differs from the one it shows.
            So "not in file" is also the way to keep it.
          -->
          <span class="not-in-file">
            <span class="t-xs note">not in file</span>
            <Button
              label="Save to file"
              variant="tertiary"
              onclick={() => session.apply(setDecorationMax(a.key, String(max.value)))}
            />
          </span>
        {/if}
      </div>
    {/each}
  </div>

  <div class="anchor">
    <span class="t-label" id="anchor-label">Anchor</span>
    <div class="corners" role="radiogroup" aria-labelledby="anchor-label">
      {#each ANCHORS as a, i (a)}
        <button
          type="button"
          role="radio"
          class="corner {a}"
          aria-checked={a === anchor}
          aria-label={ANCHOR_LABELS[a]}
          title={ANCHOR_LABELS[a]}
          tabindex={a === anchor ? 0 : -1}
          bind:this={corners[i]}
          onclick={() => chooseAnchor(a)}
          onkeydown={(e) => onAnchorKey(e, i)}
        ><span class="dot" aria-hidden="true"></span></button>
      {/each}
    </div>
  </div>

  <span class="sample">
    <Checkbox label="Sample text" checked={preview.sampleText} onChange={(on) => (preview.sampleText = on)} />
  </span>

  <Button
    label="Copy code"
    onclick={() => {
      copied = null;
      showing = true;
    }}
  />
</div>

<Popup title="Code for this placement" bind:open={showing} closable wide>
  <p class="t-body">
    Only what differs from the file is written: the file's max, anchor and tile size apply by themselves, and follow
    later edits to it.
  </p>
  {#if code.css !== null}
    <p class="t-label code-label">CSS</p>
    <pre class="t-console code">{code.css}</pre>
    <Button label={copied === "css" ? "Copied" : "Copy CSS"} onclick={() => copy("css", code.css ?? "")} />
  {/if}
  <p class="t-label code-label">Svelte</p>
  <pre class="t-console code">{code.markup}</pre>
  <Button label={copied === "markup" ? "Copied" : "Copy markup"} onclick={() => copy("markup", code.markup)} />
</Popup>

<style>
  .strip {
    /* Fields and tracks are white on the ground, as in the bar above. */
    --color-field: var(--color-panel);
    --field-label-w: auto;

    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-4) var(--space-7);
    padding: var(--space-3) var(--space-6) var(--space-3) var(--space-7);
    border-bottom: var(--rule-w) solid var(--color-bar-rule);
    background: var(--color-ground);
    color: var(--color-ink);
  }

  .axes {
    display: grid;
    gap: var(--space-3);
  }

  .axis {
    display: grid;
    grid-template-columns: 4rem 9rem 8.5rem auto;
    align-items: center;
    gap: var(--space-4);
  }

  .not-in-file {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }

  .note {
    color: var(--color-muted);
  }

  .anchor {
    display: flex;
    align-items: center;
    gap: var(--space-4);
  }

  /* Four corners of a box, 2 × 2; each target 24 px, the WCAG 2.5.8 minimum. */
  .corners {
    display: grid;
    grid-template-columns: repeat(2, 24px);
    grid-template-rows: repeat(2, 24px);
    box-shadow: inset 0 0 0 var(--rule-w) var(--color-edge);
    border-radius: var(--radius-sm);
    background: var(--color-panel);
  }

  .corner {
    position: relative;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
  }

  /* The dot sits in the corner it names, so the picker reads as the box. */
  .dot {
    position: absolute;
    width: 8px;
    height: 8px;
    border-radius: 1px;
    box-shadow: inset 0 0 0 var(--rule-w) var(--color-muted);
    transition: background var(--dur-fast) var(--ease);
  }

  .top-left .dot { top: 4px; left: 4px; }
  .top-right .dot { top: 4px; right: 4px; }
  .bottom-left .dot { bottom: 4px; left: 4px; }
  .bottom-right .dot { bottom: 4px; right: 4px; }

  .corner:hover .dot {
    background: var(--color-muted);
  }

  .corner[aria-checked="true"] .dot {
    background: var(--color-ink);
    box-shadow: none;
  }

  .corner:focus-visible {
    outline: var(--focus-w) solid var(--color-ink);
    outline-offset: calc(-1 * var(--focus-w));
  }

  .code-label {
    margin: var(--space-6) 0 var(--space-3);
  }

  .code {
    margin: 0 0 var(--space-3);
    padding: var(--space-4);
    border-radius: var(--radius-sm);
    background: var(--color-ground);
    overflow-x: auto;
    white-space: pre;
    user-select: all;
  }
</style>
