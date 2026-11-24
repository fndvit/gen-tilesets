<!--
  Temporary: Block 0 of decoration sizing (`docs/plans/decoration-sizing.md`, §1).
  Tries to reproduce B-042(a): a decoration that collapses to zero width inside an
  absolutely positioned parent although its box carries `width: columns × cellSize`.

  Every case is one decoration of 3 columns × 2 rows at 40px — so the expected box
  is 120 × 80 — placed in a 360 × 200 stage under a different parent arrangement.
  `scripts/` has no runner for it; Block 0's Playwright script reads the
  `data-case` boxes. Deleted at the end of Block 0 unless it reproduces.
-->
<script lang="ts">
  import TileDecoration from "@vit-foundation/gen-tilesets/TileDecoration.svelte";
  import { prefixedProvider, TileDecorationRenderer, type TilesetOptions } from "@vit-foundation/gen-tilesets/render";
  import { STYLE } from "./repro-style";

  const provider = prefixedProvider("/atlas");
  const ROWS = 2;
  const COLUMNS = 3;
  const CELL = 40;

  type Timing = "attached" | "detached" | "hidden";
  interface Case {
    id: string;
    stage: string;
    parent: string;
  }

  const PARENTS: Case[] = [
    { id: "block", stage: "", parent: "" },
    { id: "abs-noinset", stage: "", parent: "position:absolute" },
    { id: "abs-top-right", stage: "", parent: "position:absolute;top:0;right:0" },
    { id: "abs-left-right", stage: "", parent: "position:absolute;left:0;right:0" },
    { id: "abs-top-bottom", stage: "", parent: "position:absolute;top:0;bottom:0;right:0" },
    { id: "abs-max-content", stage: "", parent: "position:absolute;top:0;right:0;width:max-content" },
    { id: "abs-fit-content", stage: "", parent: "position:absolute;top:0;right:0;width:fit-content" },
    { id: "abs-flex-parent", stage: "", parent: "position:absolute;top:0;right:0;display:flex" },
    { id: "abs-grid-parent", stage: "", parent: "position:absolute;top:0;right:0;display:grid" },
    { id: "abs-in-flex-stage", stage: "display:flex", parent: "position:absolute;right:0" },
    { id: "fixed-in-transform", stage: "transform:translateZ(0)", parent: "position:fixed;top:0;right:0" },
    { id: "flex-item", stage: "display:flex", parent: "" },
    { id: "flex-item-end", stage: "display:flex;justify-content:flex-end", parent: "" },
    { id: "flex-column-item", stage: "display:flex;flex-direction:column;align-items:flex-end", parent: "" },
    { id: "grid-auto", stage: "display:grid;grid-template-columns:auto 1fr", parent: "" },
    { id: "grid-min-content", stage: "display:grid;grid-template-columns:min-content 1fr", parent: "" },
    { id: "inline-block", stage: "", parent: "display:inline-block" },
    { id: "float-right", stage: "", parent: "float:right" },
    { id: "table-cell", stage: "display:table", parent: "display:table-cell" },
    { id: "abs-inline-size-container", stage: "", parent: "position:absolute;top:0;right:0;container-type:inline-size" },
    { id: "abs-size-container", stage: "", parent: "position:absolute;top:0;right:0;container-type:size" },
  ];

  const RESPONSIVE: TilesetOptions["responsive"] = [{ maxWidth: 4000, sizing: "fixed" }];

  // The `responsive: true` variants were dropped in decoration sizing Block 2:
  // a decoration now refuses `options.responsive` rules in development.
  type Variant = { mount: "svelte" | "vanilla"; responsive: boolean; timing: Timing };
  const VARIANTS: Variant[] = [
    { mount: "svelte", responsive: false, timing: "attached" },
    { mount: "vanilla", responsive: false, timing: "attached" },
    { mount: "vanilla", responsive: false, timing: "detached" },
    { mount: "vanilla", responsive: false, timing: "hidden" },
  ];

  const cases = PARENTS.flatMap((p) =>
    VARIANTS.map((v) => ({
      ...p,
      ...v,
      key: `${p.id}|${v.mount}|${v.responsive ? "resp" : "plain"}|${v.timing}`,
    })),
  );

  function optionsFor(key: string, responsive: boolean): TilesetOptions {
    return { provider, seed: key, ...(responsive ? { responsive: RESPONSIVE } : {}) };
  }

  /**
   * The vanilla host, three ways an Observable-style host might build it:
   * into an attached element, into a detached one appended a frame later, or
   * into one that is `display:none` and shown a frame later.
   */
  function vanilla(el: HTMLElement, arg: { key: string; responsive: boolean; timing: Timing }) {
    const init = { style: STYLE, rows: ROWS, columns: COLUMNS, cellSize: CELL, options: optionsFor(arg.key, arg.responsive) };
    let d: TileDecorationRenderer;
    if (arg.timing === "detached") {
      const holder = document.createElement("div");
      d = new TileDecorationRenderer(holder, init);
      requestAnimationFrame(() => el.append(...holder.childNodes));
    } else {
      if (arg.timing === "hidden") el.style.display = "none";
      d = new TileDecorationRenderer(el, init);
      if (arg.timing === "hidden") requestAnimationFrame(() => (el.style.display = ""));
    }
    return { destroy: () => d.destroy() };
  }
</script>

<main>
  <h1>Decoration box repro (B-042a)</h1>
  <p>Each decoration should be {COLUMNS * CELL} × {ROWS * CELL} px.</p>
  <div class="cases">
    {#each cases as c (c.key)}
      <figure data-case={c.key}>
        <figcaption>{c.key}</figcaption>
        <div class="stage" style={c.stage}>
          <div class="parent" data-parent style={c.parent}>
            {#if c.mount === "svelte"}
              <TileDecoration style={STYLE} rows={ROWS} columns={COLUMNS} cellSize={CELL} options={optionsFor(c.key, c.responsive)} />
            {:else}
              <div use:vanilla={{ key: c.key, responsive: c.responsive, timing: c.timing }}></div>
            {/if}
          </div>
        </div>
      </figure>
    {/each}
  </div>
</main>

<style>
  main {
    font: 12px/1.4 system-ui, sans-serif;
    padding: 16px;
  }
  .cases {
    display: grid;
    grid-template-columns: repeat(auto-fill, 380px);
    gap: 12px;
  }
  figure {
    margin: 0;
  }
  figcaption {
    font-family: ui-monospace, monospace;
    font-size: 10px;
  }
  .stage {
    position: relative;
    width: 360px;
    height: 200px;
    background: #eee;
    outline: 1px dashed #999;
  }
  .parent {
    outline: 1px solid #36c;
  }
</style>
