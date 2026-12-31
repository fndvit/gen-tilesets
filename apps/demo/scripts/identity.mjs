/**
 * Makes the editor's interim pictures: the link preview and the icon fallbacks.
 *
 *   pnpm --filter @vit-foundation/tileset-editor dev            # port 5174
 *   pnpm --filter @vit-foundation/tileset-demo identity [baseUrl]
 *
 * It writes into `apps/editor/public/`, over the committed files:
 *
 *   og.png                1200 × 630, what a pasted link shows (`og:image`)
 *   favicon-32.png        the tab icon, for browsers that take no SVG icon
 *   apple-touch-icon.png  180 × 180, a home-screen icon
 *
 * **These are stand-ins** (improvement plan, Phase 0, block 1; Pol, D-03 A):
 * artwork from what exists, until the real mark arrives in Phase 2. The icon is
 * `favicon.svg`, a copy of the gallery's `filled-quarter-pink.svg`, chosen
 * because it has its own ground and so reads on a light and on a dark tab. The
 * link picture is the Mosaic template with the name and one sentence on a card,
 * set in the editor's own type and colours.
 *
 * It is a script and not three files drawn once, because the sentence is
 * written into the picture: when the sentence changes, the picture is made
 * again by running this, and the two cannot drift.
 *
 * **Mosaic is drawn by the package, not screenshotted.** A first visit opens
 * Mosaic; the script then uses the editor's own Export → Image (.png), which is
 * `renderImage`, so the picture has no grid overlay, handle or scroll bar in it
 * and is the same on any screen. Rejected: bundling the package into a page of
 * this script's own, which is a second build for one picture.
 *
 * Run it on macOS: the card is set in Helvetica Neue, the editor's `--font-ui`,
 * which other systems replace with Arial. Like `capture.mjs` it drives the
 * installed Google Chrome. It lives in `apps/demo` because that package already
 * depends on Playwright; it reads nothing from the demo.
 */
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const base = process.argv[2] ?? "http://localhost:5174/";
const out = fileURLToPath(new URL("../../editor/public/", import.meta.url));

/** The words on the card. The name is the product's; the sentence is the link preview's title (`og:title` in `index.html`), said in full. */
const NAME = "Tilefall";
const SENTENCE = "Living tile patterns for your website.";

const OG = { width: 1200, height: 630 };
const STEP_TIMEOUT = 8000;

const browser = await chromium.launch({ channel: "chrome" });

// ---- Mosaic, as the package draws it ------------------------------------------------------

/** A PNG of the Mosaic template at its design width and 2×, through Export → Image (.png). */
async function mosaic() {
  // A fresh context is a first visit, and a first visit opens Mosaic.
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await context.newPage();
  await page.goto(base, { waitUntil: "networkidle" });
  const button = (name) => page.getByRole("button", { name, exact: true });
  await button("Skip tour").click({ timeout: STEP_TIMEOUT });
  await button("More export options").click({ timeout: STEP_TIMEOUT });
  await page.getByRole("menuitem", { name: "Image (.png)…" }).click({ timeout: STEP_TIMEOUT });
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: STEP_TIMEOUT }),
    button("Download PNG").click({ timeout: STEP_TIMEOUT }),
  ]);
  const bytes = readFileSync(await download.path());
  await context.close();
  return bytes;
}

const picture = await mosaic();

// ---- The link picture ---------------------------------------------------------------------

/**
 * The card is the editor's Popup panel: white, radius 12, ink text, the section
 * header's weight. The values are `tokens.css`'s, written out because this page
 * is not the editor's.
 */
const card = `<!doctype html>
<meta charset="utf-8">
<style>
  html, body { margin: 0; }
  body {
    width: ${OG.width}px;
    height: ${OG.height}px;
    position: relative;
    overflow: hidden;
    background: #001a34 url("data:image/png;base64,${picture.toString("base64")}") center / cover no-repeat;
    font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
    color: #111111;
  }
  .card {
    position: absolute;
    left: 60px;
    bottom: 60px;
    padding: 36px 44px 40px;
    border-radius: 12px;
    background: #ffffff;
    box-shadow: 0 8px 28px rgb(0 0 0 / 0.18), 0 1px 3px rgb(0 0 0 / 0.12);
  }
  h1 { margin: 0; font-size: 84px; font-weight: 600; line-height: 1; letter-spacing: -0.02em; }
  p { margin: 20px 0 0; font-size: 32px; font-weight: 400; line-height: 1.2; }
</style>
<div class="card"><h1>${NAME}</h1><p>${SENTENCE}</p></div>`;

{
  const page = await browser.newPage({ viewport: OG, deviceScaleFactor: 1 });
  await page.setContent(card, { waitUntil: "load" });
  await page.screenshot({ path: `${out}og.png`, animations: "disabled" });
  await page.close();
  console.log(`${out}og.png`);
}

// ---- The icon's PNG forms -----------------------------------------------------------------

const icon = readFileSync(`${out}favicon.svg`).toString("base64");
for (const [name, size] of [
  ["favicon-32.png", 32],
  ["apple-touch-icon.png", 180],
]) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await page.setContent(
    `<!doctype html><style>html,body{margin:0}img{display:block;width:${size}px;height:${size}px}</style>` +
      `<img src="data:image/svg+xml;base64,${icon}">`,
    { waitUntil: "load" },
  );
  await page.screenshot({ path: `${out}${name}`, animations: "disabled" });
  await page.close();
  console.log(`${out}${name}`);
}

await browser.close();
