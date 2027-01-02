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
 * One walk counts nothing: `phoneFirstScreen` answers yes or no, at two phone sizes (`PHONE`,
 * `SMALL_PHONE`). On a phone, is the picture in
 * the first screen, with a control beside it, and does it stay there while the controls scroll?
 * (`IMPROVEMENT_PLAN.md` finding 1: "On a phone the first screen is the Grid & size form.") A no
 * fails the run, as a missing control does.
 *
 * Not measured here: what the visitor does *outside* the editor (unzip, install, write the
 * loading code). Those steps are listed by hand in `STATE.md`, because no script can count the
 * steps of a job done in someone else's project.
 */
import { chromium } from "playwright";
import { PNG } from "pngjs";

const base = process.argv[2] ?? "http://localhost:5174/";
const VIEWPORT = { width: 1440, height: 900 };
/** A phone held upright: an iPhone 13's size in CSS px, the phone the plan's audit used. */
const PHONE = { width: 390, height: 844 };
/**
 * A small phone as its browser reports it: an iPhone 13 Mini's window with Safari's bars showing
 * (Playwright's figure for it). The phone walk runs here too since block 4's review, which found
 * that a window a little under 640px high had lost the pinned picture.
 */
const SMALL_PHONE = { width: 375, height: 629 };
const STEP_TIMEOUT = 5000;

/** Runs `walk` on a first visit, in a window of `viewport`, and returns what it reports. */
async function firstVisit(browser, walk, viewport = VIEWPORT) {
  const context = await browser.newContext({
    viewport,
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
 * The share of the preview's pixels that are clearly coloured. An empty preview is white, with a
 * grey grid when the grid is switched on, so it scores 0; any tile from the gallery's shapes
 * scores far above the threshold.
 * A screenshot, not a read of the canvas, so it holds for both substrates.
 *
 * `clip` defaults to the preview on the desktop window: everything right of the sidebar and
 * below the top bar.
 */
async function colouredShare(
  page,
  clip = { x: 440, y: 60, width: VIEWPORT.width - 440, height: VIEWPORT.height - 60 },
) {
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

/**
 * On a phone: is the picture in the first screen, and does it stay while the controls scroll?
 *
 * Three things, each of which a visitor would notice the lack of:
 * - the picture is wholly inside the window before anything is scrolled, is what is on top
 *   there (not under the sidebar), and is drawn;
 * - a section of the sidebar starts in the same screen, so there is something to change;
 * - after the controls are scrolled as far as they go, the picture is where it was.
 *
 * The scroll is a wheel over the sidebar, several times, because that is what a swipe does: it
 * scrolls the sidebar and, once that is at its end, whatever is behind it. Setting `scrollTop`
 * on the sidebar alone would miss a page that scrolls the picture away.
 */
async function phoneFirstScreen(page, act) {
  await act("Skip tour", () => click(button(page, "Skip tour")));
  const view = page.viewportSize();
  const no = (reason) => ({ firstScreen: false, reason });

  const picture = page.locator('[data-tour="preview"]').first();
  const before = await picture.boundingBox();
  if (!before) return no("the picture is not drawn");
  const inside = (b) => b.x >= 0 && b.y >= 0 && b.x + b.width <= view.width && b.y + b.height <= view.height;
  if (!inside(before)) {
    return no(`the picture is at ${Math.round(before.y)} to ${Math.round(before.y + before.height)} px, in a window ${view.height} px high`);
  }
  // What is on top at the picture's corners and centre must be the preview, not the sidebar over it.
  const onTop = await page.evaluate(({ x, y, width, height }) => {
    const preview = document.querySelector('section[aria-label="Preview"]');
    const points = [
      [x + width / 2, y + height / 2],
      [x + 4, y + 4],
      [x + width - 4, y + 4],
      [x + 4, y + height - 4],
      [x + width - 4, y + height - 4],
    ];
    return points.every(([px, py]) => preview?.contains(document.elementFromPoint(px, py)));
  }, before);
  if (!onTop) return no("something covers the picture");
  const share = await colouredShare(page, before);
  if (share < DRAWN) return no(`the picture is empty (${share.toFixed(3)})`);

  // The first heading that is drawn. The sidebar's bar holds closed dialogs (Import refused,
  // Export image…), each with an `h2` of its own and no box, and they come first in the document.
  const heading = page.locator("aside h2:visible").first();
  const head = await heading.boundingBox();
  if (!head || !inside(head)) return no("no section of the sidebar starts in the first screen");

  await page.mouse.move(head.x + head.width / 2, head.y + head.height / 2);
  for (let i = 0; i < 4; i++) {
    await page.mouse.wheel(0, 4000);
    await page.waitForTimeout(250);
  }
  // The controls must have moved, or "the picture stayed" says nothing.
  const headAfter = await heading.boundingBox();
  if (headAfter && Math.abs(headAfter.y - head.y) <= 1) {
    return no("the controls did not scroll, so the walk cannot tell whether the picture stays");
  }
  const after = await picture.boundingBox();
  if (!after || Math.abs(after.y - before.y) > 1 || Math.abs(after.x - before.x) > 1) {
    return no(`the picture moved from ${Math.round(before.y)} px to ${after ? Math.round(after.y) : "nowhere"} when the controls were scrolled`);
  }
  return { firstScreen: true };
}

// ---- Run --------------------------------------------------------------------------------

const browser = await chromium.launch({ channel: "chrome" });
const results = {};
let failed = false;
const walks = {
  tour: [tour, VIEWPORT],
  firstPictureFromEmpty: [firstPictureFromEmpty, VIEWPORT],
  decorationCode: [decorationCode, VIEWPORT],
  phoneFirstScreen: [phoneFirstScreen, PHONE],
  smallPhoneFirstScreen: [phoneFirstScreen, SMALL_PHONE],
};
for (const [name, [walk, viewport]] of Object.entries(walks)) {
  try {
    results[name] = await firstVisit(browser, walk, viewport);
    if (results[name].firstScreen === false) failed = true;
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
{
  // One answer for both phones: yes only if it is yes on each, and the first no says where.
  const sized = [
    [PHONE, results.phoneFirstScreen],
    [SMALL_PHONE, results.smallPhoneFirstScreen],
  ];
  const bad = sized.find(([, r]) => r.error || !r.firstScreen);
  const at = bad && `at ${bad[0].width} × ${bad[0].height}`;
  const answer = !bad ? "yes" : bad[1].error ? `FAILED ${at}: ${bad[1].error}` : `no (${at}: ${bad[1].reason})`;
  console.log(`On a phone, the picture is in the first screen: ${answer}`);
}
if (process.argv.includes("--list")) {
  for (const [name, r] of Object.entries(results)) {
    console.log(`\n${name}`);
    (r.actions ?? []).forEach((a, i) => console.log(`  ${String(i + 1).padStart(2)}. ${a}`));
    if (r.code) console.log(`\n${r.code}`);
  }
}
process.exit(failed ? 1 : 0);
