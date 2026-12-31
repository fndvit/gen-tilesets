/**
 * How many actions a first-time visitor needs, counted by doing them.
 *
 *   pnpm --filter @vit-foundation/tileset-editor dev            # port 5174
 *   pnpm --filter @vit-foundation/tileset-demo newcomer         # counts against :5174
 *   pnpm --filter @vit-foundation/tileset-demo newcomer https://gen-tilesets-editor.vercel.app
 *
 * These are the numbers `IMPROVEMENT_PLAN.md` sets targets for, and `docs/improvement/STATE.md`
 * records after each phase. They are measured, not estimated, because the plan's argument is
 * "19 actions to a first picture": a figure nobody can re-run is a figure nobody can check.
 *
 * **One action** is one thing the visitor has to do: a click, or typing into one field. Reading
 * is not an action, which is why the tour's cost is reported as steps, separately.
 *
 * Each walk is the shortest path a newcomer could plausibly take *through the interface as it
 * is*, not the shortest path that exists. It is written as an explicit list so the count can be
 * audited by reading it. **When a phase changes the interface, the phase rewrites the walk** to
 * the new shortest path; the number then falls because the path got shorter, never because a
 * step was left out. A walk fails loudly on a missing control (it does not skip it), since a
 * skipped step would report a better number than the visitor gets.
 *
 * Every walk starts in a fresh browser context, so it is a first visit: the tour shows and
 * nothing is kept from an earlier walk.
 *
 * It lives in `apps/demo` because that package already depends on Playwright and holds the
 * other scripts that drive a browser; it reads nothing from the demo itself. Like `capture.mjs`
 * it drives the installed Google Chrome, so it needs no browser download.
 *
 * Not measured here: what the visitor does *outside* the editor (unzip, install, write the
 * loading code). Those steps are listed by hand in `STATE.md`, because no script can count the
 * steps of a job done in someone else's project.
 */
import { chromium } from "playwright";
import { PNG } from "pngjs";

const base = process.argv[2] ?? "http://localhost:5174/";
const VIEWPORT = { width: 1440, height: 900 };
const STEP_TIMEOUT = 5000;

/** Runs `walk` on a first visit and returns what it reports. */
async function firstVisit(browser, walk) {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await context.newPage();
  await page.goto(base, { waitUntil: "networkidle" });
  const actions = [];
  /** One action of the visitor's. Throws, naming the action, if the control is not there. */
  const act = async (label, fn) => {
    try {
      await fn();
    } catch (error) {
      throw new Error(`"${label}" could not be done: ${String(error).split("\n")[0]}`);
    }
    actions.push(label);
    // Let the editor settle: the next control often appears only after this one's transition.
    await page.waitForTimeout(350);
  };
  try {
    const extra = await walk(page, act);
    return { actions, ...extra };
  } finally {
    await context.close();
  }
}

const button = (page, name) => page.getByRole("button", { name, exact: true });
/** A choice in an operation step: a button in some builds of the control, a radio in others. */
const choice = (page, name) =>
  button(page, name).or(page.getByRole("radio", { name, exact: true })).first();
const click = (locator) => locator.click({ timeout: STEP_TIMEOUT });

/**
 * The share of the preview's pixels that are clearly coloured. An empty preview is white with a
 * grey grid, so it scores 0; any tile from the gallery's shapes scores far above the threshold.
 * A screenshot, not a read of the canvas, so it holds for both substrates.
 */
async function colouredShare(page) {
  // The preview is everything right of the sidebar and below the top bar.
  const clip = { x: 440, y: 60, width: VIEWPORT.width - 440, height: VIEWPORT.height - 60 };
  const { data } = PNG.sync.read(await page.screenshot({ clip }));
  let coloured = 0;
  for (let i = 0; i < data.length; i += 4) {
    const max = Math.max(data[i], data[i + 1], data[i + 2]);
    const min = Math.min(data[i], data[i + 1], data[i + 2]);
    if (max - min > 40) coloured++;
  }
  return coloured / (data.length / 4);
}
const DRAWN = 0.05;

// ---- The walks --------------------------------------------------------------------------

/** The tour, taken to its end. Reports its steps; every one is a "Next" the visitor clicks. */
async function tour(page, act) {
  await act("Start tour", () => click(button(page, "Start tour")));
  // Bounded, so a tour that never ends is an error and not a hang.
  for (let i = 0; i < 40; i++) {
    const done = button(page, "Done");
    if (await done.isVisible()) {
      await act("Done", () => click(done));
      return {};
    }
    await act("Next", () => click(button(page, "Next")));
  }
  throw new Error("the tour did not reach Done in 40 steps");
}

/** From landing to the first picture the visitor made themselves, starting from Empty. */
async function firstPictureFromEmpty(page, act) {
  await act("Skip tour", () => click(button(page, "Skip tour")));
  await act("New", () => click(button(page, "New")));
  await act("Start new (Empty is preselected)", () => click(button(page, "Start new")));
  const before = await colouredShare(page);
  if (before > DRAWN) throw new Error(`the Empty tileset is not empty (${before.toFixed(3)})`);

  await act("Add tile group", () => click(button(page, "Add tile group").first()));
  const gallery = page.locator("dialog[open]");
  await act("Type the group's name", () =>
    gallery.locator("input[type=text]").first().fill("Shapes", { timeout: STEP_TIMEOUT }),
  );
  // Four pictures: enough for the picture to read as a pattern and not one repeated tile.
  for (const name of ["Quarter · Pink", "Filled quarter · Blue", "Split · Beige", "Solid circle · Pink"]) {
    await act(`Pick "${name}"`, () => click(gallery.getByRole("button", { name, exact: true })));
  }
  await act("Add tiles", () => click(gallery.getByRole("button", { name: /^Add \d+ tiles/ })));

  await act("Add operation", () => click(button(page, "Add operation").first()));
  await act("Selection: All", () => click(choice(page, "All")));
  await act("Next: Pattern", () => click(page.getByRole("button", { name: /^Next/ })));
  await act("Pattern: Random", () => click(choice(page, "Random")));
  await act("Next: Attribute", () => click(page.getByRole("button", { name: /^Next/ })));
  await act("Attribute: Tile", () => click(choice(page, "Tile")));
  // The palette starts as one "clear" entry, so the operation draws nothing until it is changed.
  await act("Palette entry: change tile", () =>
    click(page.getByRole("button", { name: /Tile of entry 1/ })),
  );
  await act("Choose the group", () =>
    click(
      page.getByRole("button", { name: /Shapes/ }).or(page.getByRole("option", { name: /Shapes/ })).last(),
    ),
  );
  await act("Add (save the operation)", () => click(button(page, "Add")));

  await page.waitForTimeout(600);
  const after = await colouredShare(page);
  if (after < DRAWN) throw new Error(`no picture was drawn at the end (${after.toFixed(3)})`);
  return {};
}

/**
 * From landing to holding the code for one decoration. Reports the code, and whether it could be
 * pasted as it is: code that names a variable it never defines is not a finished step.
 */
async function decorationCode(page, act) {
  await act("Skip tour", () => click(button(page, "Skip tour")));
  await act("Decorations", () => click(button(page, "Decorations")));
  await act("Placement", () => click(button(page, "Placement")));
  await act("Copy code", () => click(button(page, "Copy code")));
  const dialog = page.locator("dialog[open]");
  await act("Copy markup", () => click(dialog.getByRole("button", { name: "Copy markup" })));
  const code = await page.evaluate(() => navigator.clipboard.readText());
  if (!code.trim()) throw new Error("nothing was copied");
  // Paste-ready means it says where the pattern comes from: an import, a script, or a src.
  const pasteReady = /\bimport\b|<script|\bsrc=/.test(code);
  return { code, pasteReady };
}

// ---- Run --------------------------------------------------------------------------------

const browser = await chromium.launch({ channel: "chrome" });
const results = {};
let failed = false;
for (const [name, walk] of Object.entries({ tour, firstPictureFromEmpty, decorationCode })) {
  try {
    results[name] = await firstVisit(browser, walk);
  } catch (error) {
    failed = true;
    results[name] = { error: error.message };
  }
}
await browser.close();

const count = (r) => (r.error ? `FAILED: ${r.error}` : String(r.actions.length));
console.log(`Counted against ${base}\n`);
console.log(`Tour, steps to its end:                    ${count(results.tour)}`);
console.log(`Actions to a first picture from Empty:     ${count(results.firstPictureFromEmpty)}`);
console.log(`Actions in the editor to a decoration's code: ${count(results.decorationCode)}`);
if (!results.decorationCode.error) {
  console.log(`  that code can be pasted as it is:        ${results.decorationCode.pasteReady ? "yes" : "no"}`);
}
if (process.argv.includes("--list")) {
  for (const [name, r] of Object.entries(results)) {
    console.log(`\n${name}`);
    (r.actions ?? []).forEach((a, i) => console.log(`  ${String(i + 1).padStart(2)}. ${a}`));
    if (r.code) console.log(`\n${r.code}`);
  }
}
process.exit(failed ? 1 : 0);
