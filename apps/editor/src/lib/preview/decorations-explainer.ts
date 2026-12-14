/**
 * The "How decorations work" popover's content (decoration sizing, Block 5b).
 * Pol found Placement unexplained: the only words were a hover hint on the
 * readout, which nobody finds. An (i) in the top bar opens this instead, as
 * the sidebar's sections open theirs (`tiles-explainer.ts` is the pattern).
 *
 * Its main job is the question an author asks of every control: **does this
 * change what I export?** So each param says which side it is on, in the same
 * words as the Placement strip's two group headings ("In the file", "This
 * preview only"), and the three outlines are named as the stage draws them.
 *
 * No measured figures, so `shares` is empty.
 */

import type { ExplainerContent } from "../ui/explainer.js";

export const DECORATIONS_EXPLAINER: ExplainerContent = {
  title: "How decorations work",
  intro:
    "A decoration is this tileset drawn small, inside an element of someone's page: a card, the corner of a heading. It is sized in tiles, not by the page width, so the file's breakpoints don't apply.",
  params: [
    {
      name: "Gallery",
      text: "The decoration at many sizes and shapes at once. Each shape is a window onto one picture drawn at the file's max size, anchored where the file says: what a host gets from a Fill decoration cut to that size. A host that gives a fixed count instead, such as 3 columns, gets a picture drawn at that count, which can look different. Nothing here changes the file.",
    },
    {
      name: "Placement",
      text: "One decoration in a container you resize. Use it to see how Fill or Count, Max, Anchor and Edges change what shows, and how it grows and shrinks.",
    },
    {
      name: "Container, box and tiles",
      text: "The dashed outline is the host's container. The solid outline is the decoration's own box: the container on a Fill axis, the count of tiles on a Count axis. The tiles are drawn in a corner of that box, the anchor, marked with a square.",
    },
    {
      name: "Max — in the file",
      text: "On a Fill axis, the most tiles the decoration shows. When the box is bigger than that, the tiles stay at the anchor and the rest is empty.",
    },
    {
      name: "Anchor — in the file",
      text: "The corner of the box the tiles stay pinned to. It decides which way the decoration grows as the box gets bigger.",
    },
    {
      name: "Edges — in the file",
      text: "What happens to space at the far sides that is too small for a whole tile. Whole leaves it empty. Cut draws one more tile there and lets the box's edge cut it, so the box is filled to its edge. Max still sets the most tiles drawn.",
    },
    {
      name: "Fill or Count, Cell px, Sample text — preview only",
      text: "How a host might place the decoration. They are not saved; Copy code writes them into the host's markup for you. Sample text can be dragged, to see tiles clear around text wherever it is.",
    },
  ],
  shares: [],
  sharesBy: "",
  advice:
    "In the file means exported with the tileset: every host gets it by default, unless their markup overrides it. Preview-only settings never change the file.",
  note: "Copy code gives the markup for exactly what you see, leaving out what the file already says.",
};
