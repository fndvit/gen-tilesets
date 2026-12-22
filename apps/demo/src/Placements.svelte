<!--
  **Placements** — the decoration sizing model (B-041/B-042) in the four places
  a host actually puts a decoration, plus the one mistake it reports.

  `Decorations.svelte` above is the old call, `rows={n} columns={n}
  cellSize={n}` on both axes, unchanged; this page is the new props. Per axis a
  decoration is a number of tiles (its own size) or `"fill"` (the host's size);
  the picture is generated once at `max*` and shown as a window of whole tiles
  pinned to `anchor`. **CSS owns the area, the package owns whole tiles**
  (`../gen-tileset-spec-archive/decoration-sizing/decoration-sizing.md` §2). Things to judge while resizing:

  - **Band**: drag the width. Whole columns appear and disappear on the *left*,
    away from the top-right anchor, and the tiles already showing never change.
    It passes no `maxColumns` and no `anchor`: both come from the style's own
    `decoration` block (`BAND_STYLE`, schema 7).
  - **Inset box**: both axes fill an absolute box the host sized with insets;
    the tiles grow from the bottom-right corner. Resize the window.
  - **Block div**: an ordinary div with no CSS. The width fills, and the div
    takes its height from `rows={3}` — the placement the first design failed.
  - **Phone**: no `cellSize`. The host sets `--tile-size` from its own
    `@container` rule, so below 400px the tiles are 28px instead of 44px. The
    second decoration is intrinsic and wider than the frame: it shows fewer
    whole tiles rather than shrinking them, and the page never scrolls sideways.
  - **Zero room**: off by default, two causes of one development error, each
    reported in the console once. A fill axis in an absolute box with no insets
    has no width to fill (`"fill" has no room …`). And B-042(a), the case
    Block 0 reproduced (`../gen-tileset-spec-archive/decoration-sizing/decoration-sizing.md` §11.1): an absolute
    box that is also a size container gets no size from its content, so even a
    *numbered* axis measures 0 (`` `columns: 3` has no room … ``). This replaces
    Block 0's repro page.
-->
<script lang="ts">
  import TileDecoration from "@vit-foundation/gen-tilesets/TileDecoration.svelte";
  import { prefixedProvider } from "@vit-foundation/gen-tilesets/render";
  import { BAND_STYLE, STYLE } from "./decoration-style";

  /** Drawn by the host (`App.svelte`), as for `Decorations.svelte`. */
  let { loadSalt }: { loadSalt: number } = $props();

  const provider = prefixedProvider("/atlas");

  /**
   * A tile size for the cases that pass one. Needed, not decoration: the demo
   * style's `layout.cellSize` is a 1px placeholder (`./decoration-style.ts`), so
   * a decoration with neither `cellSize` nor `--tile-size` would draw 1px tiles.
   */
  const CELL = 32;

  let bandWidth = $state(720);
  let phoneWidth = $state(375);
  let zeroRoom = $state(false);
</script>

<section class="page">
  <header>
    <h2>Placements</h2>
    <p>
      One style, the new props: per axis a number of tiles or <code>"fill"</code>, a picture generated
      at <code>max*</code> and shown as whole tiles from an <code>anchor</code>, and a tile size from
      <code>cellSize</code> or the host's <code>--tile-size</code>. Resize the window and the sliders.
    </p>
  </header>

  <div class="cases">
    <figure>
      <figcaption>
        <strong>Margin band</strong>
        <label>width <input type="range" min="120" max="1000" bind:value={bandWidth} /> <code>{bandWidth}px</code></label>
      </figcaption>
      <div class="frame" style="width: {bandWidth}px;">
        <div class="band">
          <TileDecoration
            style={BAND_STYLE}
            columns="fill"
            rows={2}
            cellSize={CELL}
            options={{ provider, loadSalt, seed: "band" }}
          />
        </div>
        <h3>A heading under a band</h3>
        <p class="text">The band fills the width; its max (16) and anchor (top-right) are the style file's.</p>
      </div>
      <code class="call">columns="fill" rows=&#123;2&#125; cellSize=&#123;{CELL}&#125; · file: maxColumns 16, anchor top-right</code>
    </figure>

    <figure>
      <figcaption><strong>Margin band, <code>edges="cut"</code></strong> (the width slider above sets it too)</figcaption>
      <div class="frame" style="width: {bandWidth}px;">
        <div class="band">
          <!-- The same seed as the band above: every tile but the cut one is the same. -->
          <TileDecoration
            style={BAND_STYLE}
            columns="fill"
            rows={2}
            cellSize={CELL}
            edges="cut"
            options={{ provider, loadSalt, seed: "band" }}
          />
        </div>
        <p class="text">The band reaches the frame's left edge, and that edge cuts the last tile. Past 16 tiles it stops.</p>
      </div>
      <code class="call">columns="fill" rows=&#123;2&#125; cellSize=&#123;{CELL}&#125; edges="cut"</code>
    </figure>

    <figure>
      <figcaption><strong>Absolute box with insets</strong></figcaption>
      <div class="frame card">
        <div class="card-text">
          <h3>A card</h3>
          <p class="text">
            The decoration fills an absolute box: <code>top: 0; right: 0; bottom: 0; width: 30%</code>.
            Both axes fill, and the tiles grow from the bottom-right corner.
          </p>
        </div>
        <div class="inset">
          <TileDecoration
            style={STYLE}
            columns="fill"
            rows="fill"
            maxColumns={8}
            maxRows={8}
            anchor="bottom-right"
            cellSize={CELL}
            options={{ provider, loadSalt, seed: "inset" }}
          />
        </div>
      </div>
      <code class="call">columns="fill" rows="fill" maxColumns=&#123;8&#125; maxRows=&#123;8&#125; anchor="bottom-right"</code>
    </figure>

    <figure>
      <figcaption><strong>Plain block div</strong></figcaption>
      <div class="frame">
        <div>
          <TileDecoration
            style={STYLE}
            columns="fill"
            rows={3}
            maxColumns={40}
            cellSize={24}
            options={{ provider, loadSalt, seed: "block" }}
          />
        </div>
        <p class="text">The div above has no CSS: its height is three rows of 24px tiles.</p>
      </div>
      <code class="call">columns="fill" rows=&#123;3&#125; maxColumns=&#123;40&#125; cellSize=&#123;24&#125;</code>
    </figure>

    <figure>
      <figcaption>
        <strong>Phone width, <code>--tile-size</code> from the host</strong>
        <label>width <input type="range" min="240" max="800" bind:value={phoneWidth} /> <code>{phoneWidth}px</code></label>
      </figcaption>
      <div class="frame phone" style="width: {phoneWidth}px;">
        <div class="phone-deco">
          <TileDecoration style={STYLE} columns="fill" rows={2} maxColumns={24} options={{ provider, loadSalt, seed: "phone-band" }} />
          <p class="text">Fill, no <code>cellSize</code>: 44px tiles, 28px at or below 400px.</p>
          <TileDecoration style={STYLE} columns={16} rows={1} anchor="top-right" options={{ provider, loadSalt, seed: "phone-wide" }} />
          <p class="text">Intrinsic, 16 columns: wider than the frame, so it shows fewer whole tiles.</p>
        </div>
      </div>
      <code class="call">.phone-deco &#123; --tile-size: 44px &#125; @container (max-width: 400px) &#123; --tile-size: 28px &#125;</code>
    </figure>

    <figure>
      <figcaption>
        <strong>Zero room (development error)</strong>
        <label><input type="checkbox" bind:checked={zeroRoom} /> mount it</label>
      </figcaption>
      <div class="frame zero">
        {#if zeroRoom}
          <!-- Absolute with no insets and no width: shrink-to-fit, so a fill axis gets 0px. -->
          <div class="no-insets">
            <TileDecoration
              style={STYLE}
              columns="fill"
              rows={2}
              maxColumns={8}
              cellSize={CELL}
              options={{ provider, loadSalt, seed: "zero" }}
            />
          </div>
          <!-- B-042(a): absolute + `container-type` with no width, so a numbered axis gets 0px too. -->
          <div class="no-insets size-container">
            <TileDecoration style={STYLE} columns={3} rows={2} cellSize={CELL} options={{ provider, loadSalt, seed: "zero-container" }} />
          </div>
          <p class="text">
            Nothing draws. The console has <code>`columns: "fill"` has no room …</code> and
            <code>`columns: 3` has no room …</code>
          </p>
        {:else}
          <p class="text">Not mounted.</p>
        {/if}
      </div>
      <code class="call">position: absolute (no insets) › columns="fill" · position: absolute; container-type: inline-size › columns=&#123;3&#125;</code>
    </figure>
  </div>
</section>

<style>
  /* Light, as `Decorations.svelte` is, and for its reason: a decoration shows the
     page's backdrop on every side, so a clipped edge has nowhere to hide. */
  .page {
    background: #fbfaf7;
    color: #1c2233;
    padding: 2.5rem 1.5rem 3.5rem;
  }

  header {
    max-width: 44rem;
    margin: 0 auto 2rem;
  }

  h2 {
    font-size: 1.6rem;
    font-weight: 300;
    margin: 0 0 0.75rem;
  }

  header p {
    margin: 0;
    color: #55606f;
    font-size: 0.9rem;
  }

  .cases {
    max-width: 1100px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 2.5rem;
  }

  figure {
    margin: 0;
    min-width: 0;
  }

  figcaption {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1.25rem;
    align-items: center;
    font-size: 0.85rem;
    margin-bottom: 0.5rem;
  }

  /* The dashed outline is the host's element, so the decoration's box can be
     judged against it. `max-width` keeps a slider value wider than the page
     from scrolling it sideways. */
  .frame {
    max-width: 100%;
    outline: 1px dashed #c9bfae;
  }

  h3 {
    font-size: 0.95rem;
    font-weight: 600;
    margin: 0.75rem 0 0.25rem;
  }

  .text {
    margin: 0.4rem 0;
    font-size: 0.84rem;
    color: #55606f;
  }

  .call {
    display: block;
    margin-top: 0.4rem;
    font-size: 0.72rem;
    color: #8a93a1;
  }

  code {
    font-family: ui-monospace, monospace;
    font-size: 0.9em;
    color: #2b4b8f;
  }

  .card {
    position: relative;
    height: 220px;
    background: #f4efe6;
  }

  .card-text {
    width: 65%;
    padding: 0.25rem 1rem;
  }

  .inset {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    width: 30%;
  }

  /* The size container is the frame; the rule sets the property on a child,
     since a container query cannot style its own container. */
  .phone {
    container-type: inline-size;
  }

  .phone-deco {
    --tile-size: 44px;
  }

  @container (max-width: 400px) {
    .phone-deco {
      --tile-size: 28px;
    }
  }

  .zero {
    position: relative;
    min-height: 80px;
  }

  .no-insets {
    position: absolute;
  }

  .size-container {
    container-type: inline-size;
  }
</style>
