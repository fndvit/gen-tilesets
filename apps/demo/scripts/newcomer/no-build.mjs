/**
 * Does the guides' "No build step" page draw tiles? Checked by doing what the guide says.
 *
 *   pnpm --filter @vit-foundation/tileset-editor dev            # port 5174
 *   pnpm --filter @vit-foundation/tileset-demo no-build         # exports from :5174
 *   pnpm --filter @vit-foundation/tileset-demo no-build https://gen-tilesets-editor.vercel.app
 *
 * It exports a zip from the editor as a first-time visitor would (Mosaic is open, press Export),
 * unzips it into an empty folder, and for each guide saves **the guide's own `index.html` block**
 * beside the export, serves the folder and looks at what was drawn.
 *
 * **The page is read out of the Markdown**, never copied into this file. A copy would be a second
 * text to keep true, and the point of the check is that the words a newcomer pastes are the words
 * that were run. The block is the one fenced as `html title="index.html"`; a guide with none, or
 * with two, fails here.
 *
 * It needs the network: the page loads the published package from the CDN it names. That is why
 * it is a script someone runs, like `count-steps.mjs`, and not a test in `pnpm test`.
 *
 * `unzip` is the system's. The demo has no archive library, and one command does not earn one.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, normalize, resolve } from "node:path";
import { chromium } from "playwright";
import { PNG } from "pngjs";

const args = process.argv.slice(2);
const keep = args.includes("--keep");
const editor = args.find((a) => !a.startsWith("--")) ?? "http://localhost:5174/";

const GUIDES = resolve(import.meta.dirname, "../../../docs/src/content/docs/guides");
/** The guides with a no-build page, and the least each must draw. */
const PAGES = [
  { guide: "getting-started.md", what: "a page tileset" },
  { guide: "decorations.md", what: "a decoration" },
];

/** The `index.html` a guide tells the reader to save. Exactly one per guide. */
function pageFrom(guide) {
  const text = readFileSync(join(GUIDES, guide), "utf8");
  const blocks = [...text.matchAll(/^```html title="index\.html"\n([\s\S]*?)\n```$/gm)];
  if (blocks.length !== 1) {
    throw new Error(`${guide} has ${blocks.length} blocks fenced as html title="index.html"; expected one`);
  }
  return blocks[0][1];
}

/** Exports the tileset a first visit opens, and returns the folder it was unzipped into. */
async function exportInto(browser, folder) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await context.newPage();
  try {
    await page.goto(editor, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Skip tour", exact: true }).click({ timeout: 5000 });
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 15000 }),
      page.getByRole("button", { name: "Export", exact: true }).click({ timeout: 5000 }),
    ]);
    const zip = join(folder, download.suggestedFilename());
    await download.saveAs(zip);
    execFileSync("unzip", ["-q", zip, "-d", folder]);
    rmSync(zip);
  } finally {
    await context.close();
  }
  for (const name of ["tileset.json", "tiles"]) {
    if (!existsSync(join(folder, name))) throw new Error(`the export has no ${name}`);
  }
}

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".avif": "image/avif",
};

/** The plainest static server: what "serve the folder" means in the guide. */
function serve(folder) {
  const server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    const file = normalize(join(folder, path === "/" ? "index.html" : path));
    if (!file.startsWith(folder) || !existsSync(file) || !statSync(file).isFile()) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    response.end(readFileSync(file));
  });
  return new Promise((done) => server.listen(0, () => done(server)));
}

/**
 * The share of the canvas that is not the page's white. Not `count-steps.mjs`'s "clearly
 * coloured": a small decoration can be dealt mostly pale tiles, which that measure reads as
 * empty. A canvas nothing was painted on is transparent, so it scores 0 here.
 */
function paintedShare(png) {
  let painted = 0;
  for (let i = 0; i < png.data.length; i += 4) {
    if (Math.min(png.data[i], png.data[i + 1], png.data[i + 2]) < 247) painted++;
  }
  return painted / (png.data.length / 4);
}
const PAINTED = 0.5;

/** Opens the served page and says what is wrong with it; an empty list means tiles drew. */
async function check(browser, address) {
  const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
  const problems = [];
  page.on("pageerror", (error) => problems.push(`script error: ${String(error).split("\n")[0]}`));
  page.on("console", (message) => {
    // A failed request is reported below, with its address; the console's line has none.
    if (message.type() !== "error" || message.text().startsWith("Failed to load resource")) return;
    problems.push(`console error: ${message.text().split("\n")[0]}`);
  });
  page.on("requestfailed", (request) => problems.push(`no answer from ${request.url()}`));
  page.on("response", (response) => {
    // A browser asks for /favicon.ico by itself; the guide's page does not name one.
    if (response.status() >= 400 && !response.url().endsWith("/favicon.ico")) {
      problems.push(`${response.status()} for ${response.url()}`);
    }
  });
  try {
    await page.goto(address, { waitUntil: "networkidle" });
    const canvas = page.locator("canvas").first();
    await canvas.waitFor({ state: "visible", timeout: 15000 }).catch(() => {});
    if ((await canvas.count()) === 0) return [...problems, "no canvas was mounted"];
    // The images decode after the canvas mounts.
    await page.waitForTimeout(1500);
    const box = await canvas.boundingBox();
    if (box === null || box.width < 1 || box.height < 1) return [...problems, "the canvas has no size"];
    const clip = {
      x: Math.max(0, box.x),
      y: Math.max(0, box.y),
      width: Math.min(box.width, 1100 - Math.max(0, box.x)),
      height: Math.min(box.height, 800 - Math.max(0, box.y)),
    };
    const share = paintedShare(PNG.sync.read(await page.screenshot({ clip })));
    if (share < PAINTED) problems.push(`only ${(share * 100).toFixed(0)}% of the canvas was painted`);
    return problems;
  } finally {
    await page.close();
  }
}

const folder = mkdtempSync(join(tmpdir(), "no-build-"));
const browser = await chromium.launch({ channel: "chrome" });
let failed = false;
try {
  await exportInto(browser, folder);
  const server = await serve(folder);
  try {
    console.log(`Exported from ${editor}\n`);
    for (const { guide, what } of PAGES) {
      writeFileSync(join(folder, "index.html"), pageFrom(guide));
      const problems = await check(browser, `http://localhost:${server.address().port}/`);
      failed ||= problems.length > 0;
      console.log(`${guide}, ${what}: ${problems.length === 0 ? "tiles drew" : "FAILED"}`);
      for (const problem of problems) console.log(`  ${problem}`);
    }
  } finally {
    server.close();
  }
} catch (error) {
  failed = true;
  console.log(`FAILED: ${error.message}`);
} finally {
  await browser.close();
  if (keep) console.log(`\nKept: ${folder}`);
  else rmSync(folder, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
