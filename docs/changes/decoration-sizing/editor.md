# Decorations preview: Gallery windows, a Placement view, and Edges
Backlog: B-041, B-042 · Tier: big · Areas: editor-shell, editor-state · Decisions: Pol, 2026-11-25 to 2026-12-14 (Gallery spots are windows onto one max-size picture; a fill axis without a file max previews at 12 with "Save to file"; Cell px is File or a fixed px as `--tile-size`; Copy code in a popup; explainer wording approved)
Output: unchanged
Package: no

## What changed
The Decorations preview shows the new sizing.
- **Gallery**: every spot is a window onto one picture drawn at the file's max size and anchored where the file says, which is what a host gets from a Fill decoration cut to that size.
- **Custom → Placement**: one decoration in a container you resize on a stage, which outlines the container, the decoration's box and the anchor. A strip sets Fill or Count per axis, Cell px and Sample text under "This preview only", and Max, Anchor and Edges under "In the file". The readout says how many tiles show, and when the last column or row is cut. Sample text is an `avoid` target that can be dragged. A zero-room notice explains an empty decoration. **Copy code** gives the host's markup for exactly what is shown, leaving out what the file already says.
- **Edges**: a Whole | Cut toggle, saved in the file's `decoration` block.
- **How decorations work**: an (i) in the top bar explains each control and which side of the file it is on.

## Notes
- New: `lib/preview/decorations-explainer.ts`, `PlacementStrip`, `PlacementStage`, `placementGeometry`; `shownColumns` uses the package's `visibleCount`.
- In development the package also logs the zero-room error to the console beside the editor's notice.
