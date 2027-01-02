<!--
  A sidebar section: a header over its content, folding.

  `09` §2 sends "visual design, layout of panels" to *nowhere*, and §3.1 repeats
  it: "Panel layout is not specified anywhere and deliberately so." So this
  component carries no obligation. The bar, the chevron and the disclosure
  semantics are `ui/Collapsible`'s, and so is the white panel an open section
  becomes; this adds only the content padding, which lines the fields up with
  the header's title.

  It sets no gap between rows; each body sets its own (6px between fields and
  between nested groups).

  `summary` is the line a closed section shows under its title, built by the
  section from values it already holds ("25 px · 14 rows · 720 wide").

  `onAdd` puts a "+" in the header for a section that holds a list
  (breakpoints, tiles, operations), so adding never needs a scroll to the end of
  the list; it opens the section too, so the new item is in view. `reveal` opens
  it from outside: the orphan notice's "Open op-2" (Stage 2 W4). Tiles' "+"
  opens the Tile gallery rather than adding at once, so it says so with
  `addHaspopup` (B-016 S3c).

  `actions` puts further header controls before the "+": the Operations
  section's (i), which opens "How operations work" (batch 01, T-07). They sit
  outside the disclosure button, so pressing one does not fold the section.

  `held` opens it from outside **and puts it back**: while true the section
  is open, and when it goes false the section returns to what it was. It is
  the onboarding tour's, for the step that points at Grid & size, which starts
  closed (improvement plan, Phase 0, block 4). The rule is `hold` in
  `tour.ts`, tested there. Not `reveal`, which only opens: a tour that left
  Grid & size open behind it would undo the default it is showing.

  **The collapsed state is transient.** `09` §12 lists persisted editor state,
  collapsed panels among them, as `[POSTPONED]`, and **E4** forbids `meta` as
  the place to put it. So it lives in `Collapsible`, per session, and neither
  reads nor writes the file.

  `tour`, `tourHeading` and `tourAdd` put a `data-tour` value on the card, its
  header and its "+", for the onboarding tour (B-017, `lib/Tour.svelte`). The
  tour finds what it points at by that attribute, so renaming a label or a
  class can't break it. Rejected: finding targets by `aria-label`, which is
  text for people and changes with the wording, or by class, which is styling.
  `Collapsible`, `IconButton`, `Button`, `TileGroup` and `OperationCard` take
  the same optional prop for the same reason; undefined, it draws nothing.

  There is no destructive look. A section whose edits can damage work is
  protected by the confirmation gate in `App.svelte` (§9.3), not by its colour.
-->
<script lang="ts">
  import { untrack, type Snippet } from "svelte";
  import { hold } from "../tour.js";
  import Collapsible from "./ui/Collapsible.svelte";
  import IconButton from "./ui/IconButton.svelte";

  interface Props {
    title: string;
    /** The *initial* state only. Nothing writes back to it (see above). */
    open?: boolean;
    /** A muted line shown while closed, from values the section already holds. */
    summary?: string | undefined;
    /** Adds an item to the section's list, from a "+" in the header. */
    onAdd?: (() => void) | undefined;
    /** The "+" button's name: "Add breakpoint". */
    addLabel?: string | undefined;
    /** Set when the "+" opens a dialog rather than adding at once: Tiles' opens the Tile gallery. */
    addHaspopup?: "dialog" | undefined;
    /** A counter: each change unfolds the section (something outside asked to show an item in it). */
    reveal?: number;
    /** While true the section is held open; afterwards it is as it was (see above). */
    held?: boolean;
    /** Header controls before the "+" (an (i) that opens an explainer). Outside the disclosure button. */
    actions?: Snippet | undefined;
    /** `data-tour` on the card, its header and its "+" (see above). */
    tour?: string | undefined;
    tourHeading?: string | undefined;
    tourAdd?: string | undefined;
    children: Snippet;
  }

  let {
    title,
    open = true,
    summary,
    onAdd,
    addLabel,
    addHaspopup,
    reveal = 0,
    held = false,
    actions,
    tour,
    tourHeading,
    tourAdd,
    children,
  }: Props = $props();

  // `open` seeds the state once. A later change to the prop would reopen a
  // section the author had just closed.
  // svelte-ignore state_referenced_locally
  let expanded = $state(open);

  $effect(() => {
    if (reveal > 0) expanded = true;
  });

  /** What the section was before it was held, or `null` while it is not held (`hold`). */
  let before: boolean | null = null;

  // Only `held` drives this. `expanded` is read untracked: the author's own
  // toggles must not run it, and while held there are none (the tour is modal).
  $effect(() => {
    const want = held;
    untrack(() => {
      const next = hold({ open: expanded, before }, want);
      before = next.before;
      expanded = next.open;
    });
  });
</script>

{#snippet header()}
  {@render actions?.()}
  {#if onAdd}{@render add()}{/if}
{/snippet}

{#snippet add()}
  <IconButton
    icon="plus"
    label={addLabel ?? `Add to ${title}`}
    haspopup={addHaspopup}
    tour={tourAdd}
    onclick={() => {
      expanded = true;
      onAdd?.();
    }}
  />
{/snippet}

<Collapsible
  {title}
  {summary}
  variant="section"
  bind:open={expanded}
  actions={onAdd || actions ? header : undefined}
  {tour}
  {tourHeading}
>
  <div class="content">
    {@render children()}
  </div>
</Collapsible>

<style>
  /* Under the header's ink rule: room on every side, the fields lined up with the title. */
  .content {
    padding: var(--space-6) var(--space-7) var(--space-7);
  }
</style>
