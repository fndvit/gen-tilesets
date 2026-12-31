<!--
  A "more actions" menu: an icon button that opens a short list of actions.

  For actions a row needs but should not show at rest: an operation's Move
  earlier, Move later and Delete (iteration 2). One click more than a bare
  icon, in exchange for a row that says what it is instead of what can be done
  to it.

  It follows the WAI-ARIA menu button pattern. Opening focuses the first enabled
  item; the arrow keys, Home and End move between items; Enter or Space runs
  one; Escape closes and returns focus to the button; Tab or a click elsewhere
  closes. The list is `position: fixed` under the button, so a scrolling,
  clipping sidebar never cuts it off; it opens upward when there is no room
  below.

  By default the trigger is the ⋯ icon button and the list right-aligns with
  it, as a row's menu does. A Split button passes its own chevron as `trigger`
  and its whole control as `anchor`, with `align="left"`: the list then opens
  under the control and lines up with its left edge, while Escape and the
  refocus after an action still go to the chevron, the thing that was pressed
  (`DESIGN_SYSTEM.md` *Menu*, *Split button*). The trigger is a snippet rather
  than an exported `show`/`close` so that opening, closing and refocusing stay
  in this one file.

  **An item is an action or a link** (improvement plan, Phase 0, block 1: the
  Help menu). A link is an `<a role="menuitem">` that opens in a new tab, as in
  the WAI-ARIA "navigation menu button" example, and not a button calling
  `window.open`: an anchor can be middle-clicked, its address can be copied,
  and no popup blocker has a say. Its name ends in a hidden "(opens in a new
  tab)" (3.2.5), and its `external` icon says the same to the eye. Enter
  follows a link by itself; Space does not, so the list presses it, because in
  a menu both keys run an item.

  **`note` is one caption line under the items** (the Help menu's version). It
  sits outside the `role="menu"` element, which may hold only menu items, and
  is tied to it by `aria-describedby`, so it is read once when the menu opens
  and is never an arrow-key stop.

  `icon` changes the default trigger's icon ("?" for Help); the ⋯ default says
  "more actions for this row".
-->
<script lang="ts" module>
  import type { Attachment } from "svelte/attachments";
  import type { IconName } from "./icons.js";

  /** What a custom `trigger` gets: wire `attach` to the button, `toggle` to its click. */
  export interface MenuTrigger {
    open: boolean;
    toggle: () => void;
    attach: Attachment<HTMLButtonElement>;
  }

  /** An item that does something in the editor. */
  export interface MenuAction {
    label: string;
    icon: IconName;
    onSelect: () => void;
    disabled?: boolean;
  }

  /** An item that leaves the editor: it opens `href` in a new tab. */
  export interface MenuLink {
    label: string;
    icon: IconName;
    href: string;
  }

  export type MenuItem = MenuAction | MenuLink;
</script>

<script lang="ts">
  import { tick, type Snippet } from "svelte";
  import Icon from "./Icon.svelte";
  import IconButton from "./IconButton.svelte";
  import { keepInside, menuRoom, placeAt, pressedOutside, type Placement } from "./popover.js";

  interface Props {
    /** The button's accessible name: "More actions for operation 2". */
    label: string;
    items: MenuItem[];
    /** Which edge of the anchor the list lines up with. */
    align?: "left" | "right";
    /** The element the list is placed against. Defaults to the trigger. */
    anchor?: HTMLElement | undefined;
    /** A button of the caller's own in place of the ⋯ icon button. */
    trigger?: Snippet<[MenuTrigger]>;
    /** The default trigger's icon. */
    icon?: IconName;
    /** One caption line under the items, read as the menu's description. */
    note?: string | undefined;
  }

  let { label, items, align = "right", anchor, trigger: custom, icon = "more", note }: Props = $props();

  let open = $state(false);
  let trigger = $state<HTMLButtonElement | undefined>(undefined);
  let list = $state<HTMLElement | undefined>(undefined);
  let place = $state<Placement>({ top: 0, left: 0, right: 0, up: false });
  const id = $props.id();
  /** The least gap between the list and the window's side, in px. */
  const MARGIN = 8;

  const attach: Attachment<HTMLButtonElement> = (el) => {
    trigger = el;
    return () => {
      if (trigger === el) trigger = undefined;
    };
  };

  /** The items the keys move between: buttons that are not disabled, and links. */
  function enabled(): HTMLElement[] {
    if (!list) return [];
    return Array.from(list.querySelectorAll<HTMLElement>("[role=menuitem]:not(:disabled)"));
  }

  function show(): void {
    const at = anchor ?? trigger;
    if (!at) return;
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    place = placeAt(at.getBoundingClientRect(), viewport, menuRoom(items.length, note !== undefined));
    open = true;
    queueMicrotask(() => {
      fit(viewport.width);
      enabled()[0]?.focus();
    });
  }

  /** Once the list has a width: keep it inside the window (a narrow screen). */
  function fit(room: number): void {
    const w = list?.getBoundingClientRect().width;
    if (w === undefined) return;
    if (align === "left") place.left = keepInside(place.left, w, room, MARGIN);
    else place.right = keepInside(place.right, w, room, MARGIN);
  }

  function close(refocus: boolean): void {
    open = false;
    if (refocus) trigger?.focus();
  }

  /**
   * Focus goes back to the button after the action has landed: a move
   * reinserts the row, which drops focus, so it is restored once the DOM has
   * settled. After a delete the button is gone and there is nothing to return to.
   *
   * It also goes back *before* the action. An item ending in "…" opens a modal
   * dialog, which remembers what had focus when it opened and returns focus
   * there when it closes; with the list already gone that would be `<body>`.
   * The refocus after the action is then a no-op, because the page behind a
   * modal is inert (found by the X3b-3 probe).
   */
  async function run(item: MenuAction): Promise<void> {
    close(true);
    item.onSelect();
    await tick();
    if (trigger?.isConnected) trigger.focus();
  }

  function onkeydown(event: KeyboardEvent): void {
    const all = enabled();
    const active = document.activeElement as HTMLElement;
    const at = all.indexOf(active);
    const go = (i: number) => all[(i + all.length) % all.length]?.focus();
    // Space on a link: a browser follows a link on Enter only, and a menu item runs on both.
    if (event.key === " " && active instanceof HTMLAnchorElement) active.click();
    else if (event.key === "ArrowDown") go(at + 1);
    else if (event.key === "ArrowUp") go(at - 1);
    else if (event.key === "Home") go(0);
    else if (event.key === "End") go(all.length - 1);
    else if (event.key === "Escape") close(true);
    else if (event.key === "Tab") close(false);
    else return;
    if (event.key !== "Tab") event.preventDefault();
  }

  function toggle(): void {
    if (open) close(true);
    else show();
  }

  function onpointerdown(event: PointerEvent): void {
    if (open && pressedOutside(event.target as Node, [list, trigger])) close(false);
  }
</script>

<svelte:window {onpointerdown} onresize={() => close(false)} />

{#if custom}
  {@render custom({ open, toggle, attach })}
{:else}
  <IconButton {icon} {label} haspopup="menu" expanded={open} bind:element={trigger} onclick={toggle} />
{/if}

{#if open}
  <!-- The panel is placed and painted here; the `role="menu"` inside it holds the items and nothing else. -->
  <div
    class="menu"
    class:up={place.up}
    class:left={align === "left"}
    bind:this={list}
    style="--top: {place.top}px; --left: {place.left}px; --right: {place.right}px;"
  >
    <div
      class="items"
      role="menu"
      tabindex="-1"
      aria-label={label}
      aria-describedby={note === undefined ? undefined : `${id}-note`}
      {id}
      {onkeydown}
    >
      {#each items as item (item.label)}
        {#if "href" in item}
          <!--
            Closing on the click leaves the link to the browser: the new tab
            still opens, and focus is on "?" when the user comes back.
          -->
          <a
            role="menuitem"
            class="item t-xs"
            tabindex="-1"
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            onclick={() => close(true)}
          >
            <Icon name={item.icon} />
            <!-- The space is in an expression: Svelte trims one written at the start of an element. -->
            <span>{item.label}<span class="sr">{" (opens in a new tab)"}</span></span>
          </a>
        {:else}
          <button
            type="button"
            role="menuitem"
            class="item t-xs"
            tabindex="-1"
            disabled={item.disabled}
            onclick={() => run(item)}
          >
            <Icon name={item.icon} />
            {item.label}
          </button>
        {/if}
      {/each}
    </div>
    {#if note !== undefined}
      <p class="note t-console" id="{id}-note">{note}</p>
    {/if}
  </div>
{/if}

<style>
  .menu {
    position: fixed;
    top: calc(var(--top) + var(--space-2));
    right: var(--right);
    z-index: 20;
    min-width: var(--menu-w);
    padding: var(--space-2);
    border-radius: var(--radius);
    background: var(--color-panel);
    box-shadow: var(--shadow-float);
  }

  .menu.left {
    right: auto;
    left: var(--left);
  }

  .menu.up {
    top: auto;
    bottom: calc(100vh - var(--top) + var(--space-2));
  }

  .items {
    display: grid;
  }

  .item {
    display: flex;
    align-items: center;
    gap: var(--space-4);
    min-height: var(--control-h);
    padding: 0 var(--space-4);
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--color-ink);
    line-height: normal;
    text-align: left;
    text-box: none;
    /* A link item reads as an item: its icon and the new tab say it is a link, not an underline. */
    text-decoration: none;
    cursor: pointer;
  }

  .item:hover:not(:disabled),
  .item:focus-visible {
    background: var(--color-hover);
  }

  .item:focus-visible {
    outline-offset: calc(-1 * var(--focus-w));
  }

  .item:disabled {
    color: var(--color-disabled);
    cursor: default;
  }

  /* The caption: set off by a hairline, muted, and aligned with the items' icons. */
  .note {
    margin: var(--space-2) 0 0;
    padding: var(--space-4) var(--space-4) var(--space-3);
    border-top: var(--rule-w) solid var(--color-secondary);
    color: var(--color-muted);
    line-height: normal;
    text-box: none;
  }

  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
