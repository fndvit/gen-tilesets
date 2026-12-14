<!--
  The Placement view's settings, a strip under the preview's top bar
  (decoration sizing §8). Shown only in Placement, so the bar keeps one row.

  ```
  THIS PREVIEW ONLY  Not saved…           │ IN THE FILE  Exported…
  Columns Fill|Count  [Count 9]  Cell px  │ Columns max [12]       Anchor ┌─┬─┐   Copy code
  Rows    Fill|Count             ☑ Sample │ Rows max    [5]               └─┴─┘
  Cell px File|24|44…                     │ Edges   Whole|Cut
  ```

  **Two kinds of setting, kept apart on purpose, and now visibly** (Pol,
  Block 5b: "does this affect the thing I will export?"). Fill or Count, the
  count, Cell px and Sample text are where a host puts a decoration, which the
  file cannot know (§6): view state, never written (**E11**). The max on a fill
  axis, the anchor and the edges are properties of the style — the picture's
  size, the corner it grows from, whether its far tile may be cut — so they
  are the file's `decoration` defaults, edited
  through `session.apply` and undoable like any edit. Each side is a labelled
  group with its consequence written under its name, visible rather than in a
  hint, because the question comes before the author thinks to hover.

  So an axis appears in both groups: its mode on the left, its max on the
  right. Rejected: one row per axis with an "in file" marker on the max field,
  which keeps the axis together but leaves the anchor and Sample text to say
  which side they are on by themselves. On a Count axis the max is not used
  (the count is the max), so the file side says that instead of hiding the
  row, which would make the max look lost.

  **Cell px is here, not in the top bar** (Block 5b), with the other
  preview-only settings; the bar then fits one row. It offers File (no size
  from the preview, so the style's own `decoration.cellSize` shows) and fixed
  sizes set as `--tile-size` on the container, as a host's CSS would. Fit,
  the Gallery's, has no meaning for a container the author sizes. The max field commits on Enter or blur, not per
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
  import { ANCHORS, MAX_AXIS, type Anchor, type Edges } from "@vit-foundation/gen-tilesets";
  import { setDecorationAnchor, setDecorationEdges, setDecorationMax } from "../../document.js";
  import { parseDecorationMax } from "../../fields.js";
  import { session } from "../../session.svelte.js";
  import NumericInput from "../NumericInput.svelte";
  import Button from "../ui/Button.svelte";
  import Checkbox from "../ui/Checkbox.svelte";
  import Popup from "../ui/Popup.svelte";
  import Toggle from "../ui/Toggle.svelte";
  import { rovingIndex } from "../ui/keys.js";
  import {
    CELL_SIZES,
    FILE_CELL,
    fileEdges,
    maxField,
    parseCount,
    placementCode,
    spotSeed,
    type Placement,
    type PlacementCell,
  } from "./decorations.js";
  import { preview } from "./view.svelte.js";
  import WidthChoices from "./WidthChoices.svelte";

  const file = $derived(session.file);
  const anchor = $derived<Anchor>(file.decoration?.anchor ?? "top-left");
  const edges = $derived<Edges>(fileEdges(file));

  const edgeChoices = [
    { value: "whole" as const, label: "Whole" },
    { value: "cut" as const, label: "Cut" },
  ];

  /** As {@link chooseAnchor}: choosing what already shows writes nothing. */
  function chooseEdges(e: Edges): void {
    if (e !== edges) session.apply(setDecorationEdges(e));
  }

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

  const cells: { value: PlacementCell; label: string }[] = [
    { value: FILE_CELL, label: "File" },
    ...CELL_SIZES.map((c) => ({ value: c as PlacementCell, label: `${c}` })),
  ];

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
  <section class="group" aria-labelledby="preview-only">
    <p class="head">
      <span class="t-label title" id="preview-only">This preview only</span>
      <span class="t-xs note">Not saved. Copy code writes it for the host.</span>
    </p>
    <div class="body">
      <div class="axes">
        {#each axes as a (a.axis)}
          {@const axis = preview.placement[a.axis]}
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
            {#if axis.mode === "count"}
              <span class="field">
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
              </span>
            {/if}
          </div>
        {/each}
        <div class="axis">
          <span class="t-label name" aria-hidden="true">Cell px</span>
          <span class="cells">
            <WidthChoices
              choices={cells}
              chosen={preview.placementCell}
              onChoose={(c) => (preview.placementCell = c)}
              label="Cell size in px"
            />
          </span>
          <span class="sample">
            <Checkbox label="Sample text" checked={preview.sampleText} onChange={(on) => (preview.sampleText = on)} />
          </span>
        </div>
      </div>
    </div>
  </section>

  <section class="group file" aria-labelledby="in-file">
    <p class="head">
      <span class="t-label title" id="in-file">In the file</span>
      <span class="t-xs note">Exported with the tileset. Hosts get it unless their code overrides it.</span>
    </p>
    <div class="body">
      <div class="axes">
        {#each axes as a (a.axis)}
          {@const max = maxField(file, a.axis)}
          <div class="max">
            <span class="t-label name" aria-hidden="true">{a.label}</span>
            {#if preview.placement[a.axis].mode === "fill"}
              <span class="field">
                <NumericInput
                  label="Max"
                  value={max.value}
                  parse={parseMax}
                  step="1"
                  commit="blur"
                  hint="The most tiles the decoration shows on this axis when it fills its container. Saved in the file as the style's default."
                  onCommit={(t) => session.apply(setDecorationMax(a.key, t))}
                />
              </span>
              {#if !max.inFile}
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
            {:else}
              <span class="t-xs note unused">Not used with Count: the count is the size.</span>
            {/if}
          </div>
        {/each}
        <!--
          A third row under the two axes, as Cell px is on the preview side: it
          applies to both axes, and a column of its own beside the anchor pushed
          Copy code onto a second line.
        -->
        <div class="max">
          <span class="t-label name" aria-hidden="true">Edges</span>
          <span class="edges">
            <Toggle
              label="Edges: whole tiles only, or fill the box and cut the far tile"
              options={edgeChoices}
              value={edges}
              onChange={chooseEdges}
            />
          </span>
        </div>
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
    </div>
  </section>

  <span class="copy">
    <Button
      label="Copy code"
      onclick={() => {
        copied = null;
        showing = true;
      }}
    />
  </span>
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
    align-items: stretch;
    gap: var(--space-4) var(--space-7);
    padding: var(--space-3) var(--space-6) var(--space-3) var(--space-7);
    border-bottom: var(--rule-w) solid var(--color-bar-rule);
    background: var(--color-ground);
    color: var(--color-ink);
  }

  /* A group: its name and consequence on one line, its controls under it. */
  .group {
    display: grid;
    align-content: start;
    gap: var(--space-3);
  }

  /* The file side, after a hairline: two groups read as two, not as one row. */
  .group.file {
    padding-left: var(--space-7);
    border-left: var(--rule-w) solid var(--color-bar-rule);
  }

  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--space-2) var(--space-4);
    margin: 0;
  }

  .title {
    font-weight: var(--weight-medium);
    color: var(--color-ink);
  }

  .body {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-4) var(--space-7);
  }

  .axes {
    display: grid;
    gap: var(--space-3);
  }

  /* Columns, Rows, then Cell px with Sample text in the last column. */
  .axis {
    display: grid;
    grid-template-columns: 4rem 9rem 8.5rem auto;
    align-items: center;
    gap: var(--space-4);
    min-height: var(--control-h);
  }

  .max {
    display: grid;
    grid-template-columns: 4rem 8.5rem auto;
    align-items: center;
    gap: var(--space-4);
    min-height: var(--control-h);
  }

  /* Spans the field and the note's columns: it stands where the field would. */
  .unused {
    grid-column: 2 / -1;
  }

  .cells {
    grid-column: 2 / 4;
  }

  .copy {
    align-self: center;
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

  /* As wide as the preview side's Fill | Count, so the two labels never truncate. */
  .edges {
    grid-column: 2 / -1;
    width: 9rem;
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
