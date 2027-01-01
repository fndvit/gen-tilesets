---
title: For coding agents
description: Instructions for an AI coding agent that was asked to add an exported tileset to a project.
sidebar:
  order: 8
---

This page is written for an AI coding agent. The editor's export window gives its user a short
prompt that sends you here. If you are a person, [Getting started](/guides/getting-started/) says
the same things at more length.

You were asked to add a tile pattern to a project. Do not write the package's API from memory: it
is small, it is `0.x`, and it is probably not in your training data. Everything you need is below.

## What you were given

The user exported `tileset.zip` from the editor. Unzipped, it holds two things:

```
tileset.json
tiles/<tileId>/<assetId>.<ext>
```

`tileset.json` is the design. `tiles/` holds its images. Every image path in the JSON is relative to
the zip's root, with no leading slash: `tiles/t1/a1.svg`. **Move `tiles/` as one folder and change
nothing inside it.** A renamed or flattened file breaks the pattern with no build error.

If you cannot find the two in the project, ask the user where they unzipped them. Move them to
their places below; do not leave a second copy in the project.

## The package

`@vit-foundation/gen-tilesets`, at **exactly the version the user's prompt names**. A newer `0.x`
version may draw a different picture from the one they designed.

**In a project with a `package.json`**, install it with the project's own package manager, pinned
exactly. With npm:

```sh
npm install --save-exact @vit-foundation/gen-tilesets@<version>
```

**On a plain page with no build step, install nothing.** The page loads that same version from a
CDN: go to [the plain page](#on-a-plain-html-page-with-no-build-step) below.

## 1. Place the two halves

The image paths are relative, so the browser resolves them against the address of the page the
pattern is on, unless a provider anchors them (step 3). With a bundler, serve `tiles/` at the
site's root, as `/tiles/…`, and import `tileset.json`, so it is bundled and cannot 404.

| Project | `tiles/` | `tileset.json` |
| --- | --- | --- |
| SvelteKit | `static/tiles/` | anywhere under `src/`, imported |
| Vite, with any framework or none | `public/tiles/` | anywhere under `src/`, imported |
| Another bundler or framework | its folder of static files, so the site serves `/tiles/…` | imported, or served and fetched |
| A plain HTML page, no build step | beside the page | beside the page, fetched |

## 2. Load the file

```ts
import { loadTilesetFile } from "@vit-foundation/gen-tilesets";
import raw from "./tileset.json";

const file = loadTilesetFile(raw);
```

**Do not skip `loadTilesetFile`.** It upgrades a file written by an older version and validates it,
and throws if either fails. The renderer does not validate in a production build, so an unchecked
file is undefined behaviour there.

## 3. Draw it

Pick the one of the three ways below that fits the project. The first two need a provider, which
tells the renderer where the images are:

```ts
import { prefixedProvider } from "@vit-foundation/gen-tilesets/render";

// The site's base path. In a Vite project: import.meta.env.BASE_URL.
// In SvelteKit 3: resolve("/") from "$app/paths". Otherwise "/" for a site served from its root.
// A trailing slash or none, both work.
const provider = prefixedProvider("/");
```

Create it once per component or module, never inline in markup or inside a render function.

The styles need nothing from you: the Svelte component brings its own, and `TilesetRenderer` adds
them to the page when it is built.

### In a Svelte 5 project

```svelte
<script>
  import { loadTilesetFile } from "@vit-foundation/gen-tilesets";
  import Tileset from "@vit-foundation/gen-tilesets/Tileset.svelte";
  import { prefixedProvider } from "@vit-foundation/gen-tilesets/render";
  import raw from "./tileset.json";

  const file = loadTilesetFile(raw);
  const provider = prefixedProvider("/");
</script>

<div class="pattern">
  <Tileset {file} options={{ provider }} />
</div>

<style>
  /* The host sets the width. The tileset reserves its own height. */
  .pattern { width: 100%; }
</style>
```

The component needs `svelte` 5.20 or later. In a Svelte 4 project, use the class below.

### Anywhere else

`TilesetRenderer` is a plain class with no framework in it. It draws into an element, so build it
once the element exists (on mount, in an effect), and destroy it when the element goes:

```js
import { TilesetRenderer } from "@vit-foundation/gen-tilesets/render";

const renderer = new TilesetRenderer(element, { file, options: { provider } });
// Later, if something changes: renderer.update({ options: { provider, seed: "b" } });
// When the element is removed: renderer.destroy();
```

For React there is a ten-line wrapper in
[Without Svelte](/guides/without-svelte/#a-wrapper-for-another-framework). Copy it from there,
with the two things it puts on its host element: `display: contents` and `data-tileset-wrapper`.
An element you draw into directly, as above, needs neither.

### On a plain HTML page, with no build step

Load the built package from a CDN, with the user's version in both addresses:

```html
<div id="tiles"></div>
<script type="module">
  import { loadTilesetFile } from "https://esm.sh/@vit-foundation/gen-tilesets@0.13.0";
  import { TilesetRenderer } from "https://esm.sh/@vit-foundation/gen-tilesets@0.13.0/render";

  const file = loadTilesetFile(await (await fetch("./tileset.json")).json());
  new TilesetRenderer(document.querySelector("#tiles"), { file });
</script>
```

No provider is needed here, because `tiles/` is beside the page. If the page is in another folder
than `tiles/`, import `prefixedProvider` from the second address and pass it as above.
[No build step](/guides/getting-started/#no-build-step) has the complete page.

- **The page must be served over http.** Opened from disk (`file://`), the browser refuses the
  fetch and nothing draws. Tell the user to run any static server in the folder, for example
  `python3 -m http.server`.
- **The page now depends on a third party, esm.sh, each time it loads.** Tell the user.

## 4. Where it goes, and how big it is

The tileset is as wide as the element it is in, and it sets its own height from the design. So give
that element no height. A block element already has a width; in a flex row or another
shrink-to-fit parent it collapses, so give it one there.

If the user has not said where on the site the pattern goes, ask before you choose. If there is no
page yet and you cannot ask, a new page with the pattern as a band across its top is the plainest
choice.

Three things look like faults and are not:

- **The outer columns can be cut at both sides.** A design may overhang its box (its bleed), so
  the canvas is then wider than the element and clipped by it.
- **The picture is the same on every load**, also when `tileset.json` has `reseedOnLoad` or
  `reseedAssetsOnLoad` set to `true`. Those flags only say what changes when the page passes a
  different `options.loadSalt`, and it is `0` unless you pass one. If they are set, tell the user,
  and see [Options](/guides/options/) before adding it.
- **The pattern is decoration.** The renderer marks it `aria-hidden`. Add no alt text and no role.

## What fails without a word

- **A page that is not at the site's root, with no provider.** The image paths are relative, so on
  `/deep/page` the browser asks for `/deep/tiles/…` and gets a 404. `prefixedProvider` anchors them.
- **A missing image.** Nothing is drawn in its place: the cell stays empty. Pass
  `options.onAssetError` to hear about it: `(ref, cause) => …`, where `ref` is
  `{ tileId, assetId, meta }`.
- **A misspelled option from the CDN.** A CDN serves the production build, which checks nothing.
  With a bundler, the development build throws on a bad option or an unchecked file.
- **A new provider on every render.** The renderer then asks again for every image. Create it once.

A development build may also warn that an image is smaller than the cell it is drawn in. Do not
edit the files in `tiles/`. Pass the warning on to the user, who can export larger images from the
editor.

## Check your work

In a browser: run the site and open the page. There should be one `<canvas>` inside the element you
chose, with tiles painted on it, and no 404 for anything under `tiles/`.

Without a browser, the canvas cannot be seen: it exists only once the script has run, so the
served HTML shows an empty element. Check what you can: the build succeeds, and the running site
answers 200 for every `meta.src` path in `tileset.json`. Say to the user that you did not see it
drawn.

## If the user asks for more

- A small block of tiles beside other content, not a whole band: [Decorations](/guides/decorations/).
- Tiles that keep clear of a heading laid over them: [Hosting over content](/guides/hosting-over-content/).
- A new picture on each load, a different seed, tiles that can be clicked: [Options](/guides/options/).
- A different shape at different widths: [One design, many shapes](/guides/responsive/).
