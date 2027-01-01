# gen-tilesets

Procedural tilesets for the web: a deterministic generator, and a renderer that draws its output in
any page, with or without Svelte.

![A generated tileset filling a page header](packages/tileset/docs/images/hero.png)

- **[Editor](https://gen-tilesets-editor.vercel.app)**: design which tiles exist and the rules that
  place, rotate, scale and fade them across a grid, then export a zip.
- **[`@vit-foundation/gen-tilesets`](packages/tileset)**: the package that draws the export in your
  page. The same file and the same seed always produce the same picture, on any machine. The tileset
  scales with its container, can change its shape at breakpoints, and can keep clear of the text laid
  over it.

## Install

```sh
npm install @vit-foundation/gen-tilesets
```

Pin an exact version: the package is `0.x`, and a minor version may change the generated output.
`svelte@^5.20` is an optional peer dependency, needed only for the Svelte components.

No npm and no bundler? [No build step](#no-build-step) loads the package from a CDN.

## Usage

The editor exports `tileset.zip`, which holds `tileset.json` and a `tiles/` folder of images. Serve
`tiles/` as it is, keeping its internal structure. Then load the JSON with `loadTilesetFile`, which
upgrades and validates it and throws if the file is invalid, and render it.

### Vanilla JS

```js
import { loadTilesetFile } from "@vit-foundation/gen-tilesets";
import { TilesetRenderer } from "@vit-foundation/gen-tilesets/render";

const file = loadTilesetFile(await (await fetch("/tileset.json")).json());
const renderer = new TilesetRenderer(document.querySelector("#hero"), { file });

renderer.update({ options: { seed: "another" } }); // change anything later
renderer.destroy();                                  // remove everything it added
```

The renderer injects its own stylesheet, so there is nothing else to include. The same class works
in Observable Framework, and a React or Vue wrapper around it is about ten lines. See
[Without Svelte](https://gen-tilesets-editor.vercel.app/docs/guides/without-svelte/).

### Svelte

```svelte
<script>
  import { loadTilesetFile } from "@vit-foundation/gen-tilesets";
  import Tileset from "@vit-foundation/gen-tilesets/Tileset.svelte";
  import raw from "./tileset.json";

  const file = loadTilesetFile(raw);
</script>

<Tileset {file} />
```

`<Tileset>` takes the same `file` and `options` as `TilesetRenderer`. Its width comes from its parent,
and it reserves its own height.

### No build step

A plain HTML page can load the package from a CDN, with no npm and no bundler. Save this as
`index.html` beside the `tileset.json` and `tiles/` of the unzipped export:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>My tileset</title>
  </head>
  <body>
    <div id="tiles"></div>
    <script type="module">
      import { loadTilesetFile } from "https://esm.sh/@vit-foundation/gen-tilesets@0.13.0";
      import { TilesetRenderer } from "https://esm.sh/@vit-foundation/gen-tilesets@0.13.0/render";

      const file = loadTilesetFile(await (await fetch("./tileset.json")).json());
      new TilesetRenderer(document.querySelector("#tiles"), { file });
    </script>
  </body>
</html>
```

Serve the folder, for example with `python3 -m http.server`. A page opened from disk by
double-clicking it is not allowed to fetch `tileset.json`, so nothing draws. The version is pinned
in both addresses and must be the same in both.
→ [Getting started](https://gen-tilesets-editor.vercel.app/docs/guides/getting-started/#no-build-step) has the rest: jsDelivr, and how to get the
development checks on a plain page.
[Decorations](https://gen-tilesets-editor.vercel.app/docs/guides/decorations/#no-build-step) has the same page for a decoration.

### Where the images go

Image paths in `tileset.json` are relative (`tiles/water/a1.svg`). On any page other than the site
root, anchor them with `prefixedProvider`, or the browser looks for them under the page's own path:

| Setup | `tiles/` goes in | Provider |
| --- | --- | --- |
| SvelteKit 3 | `static/tiles/` | `prefixedProvider(resolve("/"))`, with `resolve` from `$app/paths` |
| SvelteKit 2 | `static/tiles/` | `prefixedProvider(base)`, with `base` from `$app/paths` |
| Vite | `public/tiles/` | `prefixedProvider(import.meta.env.BASE_URL)` |
| Plain HTML | beside the page, or at the site root | none beside the page; `prefixedProvider("/")` at the site root |
| Observable Framework | stays in the zip, in `src/` | one that reads from the zip: [the recipe](https://gen-tilesets-editor.vercel.app/docs/guides/without-svelte/#observable-framework) |

```js
import { prefixedProvider } from "@vit-foundation/gen-tilesets/render";

const options = { provider: prefixedProvider(import.meta.env.BASE_URL) };
```

A missing image is never replaced. Its cell stays empty, and `options.onAssetError` reports it.
→ [Getting started](https://gen-tilesets-editor.vercel.app/docs/guides/getting-started/)

## Features

### Deterministic, with variation on request

With no options, the same file always draws the same picture. Pass `seed` to place one file twice
with different pictures, or `loadSalt` to get a new picture on every page load.

### Canvas or DOM

The default `substrate: "canvas"` paints one seamless bitmap. `substrate: "dom"` renders one element
per cell instead, so each cell can be hit-tested. Under either, a server-rendered page carries an
empty box that reserves the tileset's space, and the tiles are drawn in the browser.
→ [Options](https://gen-tilesets-editor.vercel.app/docs/guides/options/)

### Hosting over content

![Tiles cleared around a heading and a paragraph](packages/tileset/docs/images/avoid.png)

Name the elements laid over the tileset, and every tile they overlap is hidden. The mask follows the
page's real layout as text rewraps and elements move.

```js
{ avoid: { targets: "h1, p, .cta", padding: 8 } }
```

→ [Hosting over content](https://gen-tilesets-editor.vercel.app/docs/guides/hosting-over-content/)

### One design, many shapes

![The same design at desktop and phone widths](packages/tileset/docs/images/responsive.png)

A file's rows, columns and cell size can change without a second file. `reshape(file, { rows: 3 })`
reuses a design at another size. Responsive rules, written in the editor or passed in code, change
the shape with the width of the tileset's box.

```json
"responsive": [{ "maxWidth": 500, "columns": 9, "rows": 14 }]
```

→ [One design, many shapes](https://gen-tilesets-editor.vercel.app/docs/guides/responsive/)

### Decorations

![Small tile blocks around a page](packages/tileset/docs/images/decorations.png)

Author one decoration style and place it as small blocks of any size around a page. Each placement
gets its own seed. An axis is a number of tiles, or `"fill"`: as many whole tiles as the host's
layout gives room for, up to a max, from one picture that never reshuffles as it resizes.

```svelte
<TileDecoration {style} rows={3} columns={2} cellSize={44} options={{ seed: "top-left" }} />
<TileDecoration {style} rows={2} columns="fill" maxColumns={16} anchor="top-right" edges="cut" />
```

→ [Decorations](https://gen-tilesets-editor.vercel.app/docs/guides/decorations/)

## Options

Every setting is a field of one optional `options` object:

| Field | Default | Purpose |
| --- | --- | --- |
| `seed` | the file's `defaultSeed` | A different picture from the same file. |
| `loadSalt` | `0` | A different picture on each load. |
| `substrate` | `"canvas"` | `"dom"` for per-cell hit-testing. |
| `overflow` | `"hidden"` | `"visible"` lets tiles show past the box (`"dom"` only). |
| `sizing` | `"fluid"` | `"fixed"` keeps cells at their pixel size and crops instead of scaling. |
| `align` | `{ x: "center", y: "top" }` | Which side is cropped. |
| `avoid` | off | Elements to keep clear: `{ targets, padding }`. |
| `responsive` | the file's rules | Breakpoint rules that replace the file's. `[]` turns them off. |
| `provider` | `defaultProvider` | How an image path becomes a URL. |
| `onAssetError` | none | Called when an image fails to load. |

The `TilesetOptions` type documents every field. →
[Options](https://gen-tilesets-editor.vercel.app/docs/guides/options/)

## Documentation

The docs site is at <https://gen-tilesets-editor.vercel.app/docs/>. The guides:

- [Getting started](https://gen-tilesets-editor.vercel.app/docs/guides/getting-started/): from the editor's export to tiles on screen
- [Options](https://gen-tilesets-editor.vercel.app/docs/guides/options/): every setting, the two substrates, fixed sizing, sizing with CSS
- [Hosting over content](https://gen-tilesets-editor.vercel.app/docs/guides/hosting-over-content/)
- [One design, many shapes](https://gen-tilesets-editor.vercel.app/docs/guides/responsive/): `reshape` and responsive rules
- [Decorations](https://gen-tilesets-editor.vercel.app/docs/guides/decorations/)
- [Without Svelte](https://gen-tilesets-editor.vercel.app/docs/guides/without-svelte/): plain JS, Observable Framework, React
- [The engine](https://gen-tilesets-editor.vercel.app/docs/guides/engine/): `generate()`, cell attributes, and geometry for building tools

## This repository

| Path | What |
| --- | --- |
| [`packages/tileset`](packages/tileset) | `@vit-foundation/gen-tilesets`, the engine and renderer. The only published package. |
| [`apps/editor`](apps/editor) | The editor. |
| [`apps/docs`](apps/docs) | The documentation site, including the [guides](apps/docs/src/content/docs/guides). |
| [`apps/demo`](apps/demo) | Fixture pages for the renderer, and the page the README images are shot from. |

### Development

```sh
pnpm install
pnpm test
pnpm typecheck
pnpm --filter @vit-foundation/tileset-editor dev   # editor on :5174
pnpm --filter @vit-foundation/tileset-demo dev     # demo on :5173
```

[`CHANGELOG.md`](CHANGELOG.md) says what changed per version. Releasing is in
[`packages/tileset/RELEASING.md`](packages/tileset/RELEASING.md).

## License

MIT
