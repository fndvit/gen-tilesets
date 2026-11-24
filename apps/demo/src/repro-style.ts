// Temporary: Block 0 of decoration sizing. A one-tile style, every cell filled,
// so a box of the right size is unmistakable.
import { loadTilesetFile } from "@vit-foundation/gen-tilesets";

export const STYLE = loadTilesetFile(
  {
    schemaVersion: 2,
    engineVersion: "0.0.0",
    config: {
      rows: 1,
      columns: 1,
      defaultSeed: "repro",
      assetSalt: 0,
      tiles: [
        {
          id: "t5",
          name: "solidPink",
          assets: [{ id: "a1", weight: 1, meta: { src: "tiles/t5/a1.svg", width: 12, height: 12 } }],
        },
      ],
      operations: [
        {
          id: "fill",
          salt: 0,
          selection: { type: "all" },
          source: { type: "random" },
          target: "tileId",
          mapping: { palette: [{ tileId: "t5", weight: 1 }] },
          blend: "set",
        },
      ],
    },
    layout: { cellSize: 1, referenceWidth: 1, yOffset: 0, horizontalAlignment: "column" },
  },
  "repro style",
);
