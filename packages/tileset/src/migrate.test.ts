/**
 * Migration — `06-config-schema.md` §4.3, §4.5.
 *
 * The property that matters is the pair: a migrated file **validates**, and is
 * otherwise **identical to what went in**. A migration that quietly changed
 * anything else would be the coercion §9.2 keeps out of `validate()`, relocated
 * rather than removed.
 */

import { describe, expect, it } from "vitest";
import { generate } from "./generate.js";
import { hash, selectionChannel, stage1 } from "./hash.js";
import { migrate, MIGRATIONS } from "./migrate.js";
import type { TilesetFile } from "./types.js";
import { SCHEMA_VERSION, validate } from "./validate.js";

/** A current file that validates clean, used as the shape everything else varies. */
const current = (): TilesetFile => ({
  schemaVersion: SCHEMA_VERSION,
  engineVersion: "0.0.0",
  config: {
    rows: 4,
    columns: 6,
    defaultSeed: "sunset-3",
    assetSalt: 0,
    reseedAssetsOnLoad: false,
    tiles: [{ id: "leaf", name: "leaf", assets: [{ id: "a1", weight: 1 }] }],
    operations: [
      {
        id: "op1",
        salt: 3,
        reseedOnLoad: false,
        selection: [{ type: "checkerboard", parity: 1 }],
        source: { type: "constant" },
        target: "tileId",
        mapping: { palette: [{ tileId: "leaf", weight: 1 }] },
        blend: "set",
      },
    ],
  },
  layout: { cellSize: 175, referenceWidth: 1280, yOffset: 0.25, horizontalAlignment: "gutter" },
});

/**
 * The same document as an older version wrote it: before v6 (B-033) each
 * Operation's `selection` was one Selection object, not a list of layers. v6
 * differs from the current version by the number alone.
 */
const older = (schemaVersion: number): Record<string, unknown> => {
  const file = current();
  if (schemaVersion >= 6) return { ...file, schemaVersion };
  return {
    ...file,
    schemaVersion,
    config: { ...file.config, operations: file.config.operations.map((op) => ({ ...op, selection: op.selection[0] })) },
  };
};

/** The same document as it would have been written before ADR-005. */
const v1 = (): Record<string, unknown> => older(1);

describe("migrate — the v1 → current path", () => {
  it("upgrades a v1 file, one row at a time", () => {
    const outcome = migrate(v1());
    expect(outcome.kind).toBe("migrated");
    if (outcome.kind !== "migrated") return;
    expect((outcome.file as TilesetFile).schemaVersion).toBe(SCHEMA_VERSION);
    expect(outcome.steps.map((s) => [s.from, s.to])).toEqual([
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
    ]);
  });

  /**
   * §4.3's *nothing to do*, asserted rather than asserted-about. ADR-005's only
   * reach into the file was widening `Operation.target`'s admissible set, so
   * there is nothing in a v1 document to convert.
   */
  it("changes nothing but the version number, and wraps the selection (5 → 6)", () => {
    const outcome = migrate(v1());
    if (outcome.kind !== "migrated") throw new Error("expected a migration");
    expect(outcome.file).toEqual(current());
  });

  /** The whole point: an old file opens. */
  it("produces a file that validates clean", () => {
    const outcome = migrate(v1());
    if (outcome.kind !== "migrated") throw new Error("expected a migration");
    expect(validate(outcome.file)).toEqual([]);
  });

  /** Whole-value — the caller may still be holding the pre-import document. */
  it("does not mutate its input", () => {
    const before = v1();
    migrate(before);
    expect(before.schemaVersion).toBe(1);
  });

  /**
   * Migration is not validation (**C5**). A file that is invalid for an
   * unrelated reason still migrates; `validate()` then reports the real problem
   * at its own path, rather than the version standing in for it.
   */
  it("migrates a file that is invalid for an unrelated reason", () => {
    const broken = { ...v1(), somethingElse: true };
    const outcome = migrate(broken);
    expect(outcome.kind).toBe("migrated");
    if (outcome.kind !== "migrated") return;
    expect(validate(outcome.file).map((e) => [e.code, e.path])).toEqual([
      ["UNKNOWN_KEY", "/somethingElse"],
    ]);
  });
});

describe("migrate — the v2 → v3 path", () => {
  /**
   * 0.7.0's row. `responsive` is optional, and a v2 file has none, which is what
   * "one shape at every width" always was — so there is nothing to convert.
   */
  it("changes nothing but the version number, and adds no rules", () => {
    const before = older(2);
    const outcome = migrate(before);
    if (outcome.kind !== "migrated") throw new Error("expected a migration");
    expect(outcome.steps.map((s) => [s.from, s.to])).toEqual([
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
    ]);
    expect(outcome.file).toEqual(current());
    expect("responsive" in (outcome.file as object)).toBe(false);
    expect(validate(outcome.file)).toEqual([]);
  });
});

describe("migrate — the v3 → v4 path", () => {
  /**
   * 0.8.0's row. `translateX`/`translateY` only widen `Operation.target`, so a v3
   * file uses neither and there is nothing to convert.
   */
  it("changes nothing but the version number", () => {
    const before = older(3);
    const outcome = migrate(before);
    if (outcome.kind !== "migrated") throw new Error("expected a migration");
    expect(outcome.steps.map((s) => [s.from, s.to])).toEqual([
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
    ]);
    expect(outcome.file).toEqual(current());
    expect(validate(outcome.file)).toEqual([]);
  });
});

describe("migrate — the v4 → v5 path", () => {
  /**
   * B-009's row, and the first that rewrites content: the old `everyNth` (every
   * nth column or row) is `rowColumn` now, and the name counts row-major.
   */
  const v4With = (selection: unknown): Record<string, unknown> => {
    const file = current();
    return {
      ...file,
      schemaVersion: 4,
      config: { ...file.config, operations: [{ ...file.config.operations[0], selection }] },
    };
  };
  // From v4 the path runs on through 5 -> 6, which wraps each selection.
  const migrated = (before: unknown): Record<string, unknown> => {
    const outcome = migrate(before);
    if (outcome.kind !== "migrated") throw new Error("expected a migration");
    return outcome.file as Record<string, unknown>;
  };

  it("changes nothing but the version number when no everyNth is present", () => {
    const before = older(4);
    const outcome = migrate(before);
    if (outcome.kind !== "migrated") throw new Error("expected a migration");
    expect(outcome.steps.map((s) => [s.from, s.to])).toEqual([
      [4, 5],
      [5, 6],
      [6, 7],
    ]);
    expect(outcome.file).toEqual(current());
    expect(validate(outcome.file)).toEqual([]);
  });

  it("renames everyNth to rowColumn and leaves its parameters alone", () => {
    const before = v4With({ type: "everyNth", axis: "row", n: 2, offset: 1 });
    const after = migrated(before) as unknown as TilesetFile;
    expect(after.config.operations[0]!.selection).toEqual([{ type: "rowColumn", axis: "row", n: 2, offset: 1 }]);
    // Nothing else in the file moved.
    expect({ ...after, config: { ...after.config, operations: [] } }).toEqual({
      ...before,
      schemaVersion: SCHEMA_VERSION,
      config: { ...(before.config as object), operations: [] },
    });
    expect(validate(after)).toEqual([]);
  });

  /**
   * The point of the row: a v4 file draws exactly as it did. The old rule no
   * longer exists under its old name, so the picture is pinned by hand —
   * every 3rd **column** of a 4-column grid, columns 0 and 3 in every row.
   */
  it("draws a migrated file exactly as the old rule did", () => {
    const before = v4With({ type: "everyNth", axis: "column", n: 3, offset: 0 });
    const config = before.config as TilesetFile["config"];
    config.rows = 3;
    config.columns = 4;
    config.operations[0] = {
      ...config.operations[0]!,
      source: { type: "constant" },
      target: "rotation",
      mapping: { range: [90, 90] },
    };
    const rotations = (c: TilesetFile["config"]) => generate(c, "sunset-3").cells.map((s) => s.rotation);

    const after = migrated(before) as unknown as TilesetFile;
    expect(rotations(after.config)).toEqual([
      90, 0, 0, 90,
      90, 0, 0, 90,
      90, 0, 0, 90,
    ]);
    // The accepted cost (B-009 Block 1): the same config handed to `generate()`
    // without `migrate()` gets the new row-major count — cells 0, 3, 6 and 9.
    // Since v6 (B-033) it needs the selection as a list for that, too.
    expect(rotations({ ...config, operations: [{ ...config.operations[0]!, selection: [{ type: "everyNth", n: 3, offset: 0, axis: "column" }] }] })).toEqual([
      90, 0, 0, 90,
      0, 0, 90, 0,
      0, 90, 0, 0,
    ]);
  });

  it("survives a malformed config or operations, for validate() to report", () => {
    for (const config of [undefined, null, 3, "config", []]) {
      const before = { ...current(), schemaVersion: 4, config };
      expect(migrated(before)).toEqual({ ...before, schemaVersion: SCHEMA_VERSION });
    }
    for (const operations of [undefined, null, {}, "ops"]) {
      const file = current();
      const before = { ...file, schemaVersion: 4, config: { ...file.config, operations } };
      expect(migrated(before)).toEqual({ ...before, schemaVersion: SCHEMA_VERSION });
    }
    // Operations and selections that are not objects pass through untouched,
    // beside one that is renamed.
    const file = current();
    const ops = [null, 7, { id: "x" }, { id: "y", selection: "everyNth" }, { id: "z", selection: { type: "everyNth", n: 2 } }];
    const after = migrated({ ...file, schemaVersion: 4, config: { ...file.config, operations: ops } });
    expect((after.config as { operations: unknown[] }).operations).toEqual([
      null,
      7,
      { id: "x" },
      { id: "y", selection: "everyNth" },
      { id: "z", selection: [{ type: "rowColumn", n: 2 }] },
    ]);
  });

  it("does not mutate its input", () => {
    const before = v4With({ type: "everyNth", axis: "column", n: 3, offset: 0 });
    const snapshot = structuredClone(before);
    migrated(before);
    expect(before).toEqual(snapshot);
  });
});


describe("migrate — the v5 → v6 path", () => {
  /**
   * B-033's row: a selection is a list of layers, so each older selection is
   * wrapped in a one-item list, and nothing else moves.
   */
  const migrated = (before: unknown): Record<string, unknown> => {
    const outcome = migrate(before);
    if (outcome.kind !== "migrated") throw new Error("expected a migration");
    return outcome.file as Record<string, unknown>;
  };

  it("wraps each selection in a list and changes nothing else", () => {
    const outcome = migrate(older(5));
    if (outcome.kind !== "migrated") throw new Error("expected a migration");
    expect(outcome.steps.map((s) => [s.from, s.to])).toEqual([
      [5, 6],
      [6, 7],
    ]);
    expect(outcome.file).toEqual(current());
    expect(validate(outcome.file)).toEqual([]);
  });

  /**
   * The point of the row: a v5 file draws exactly as it did. A `random`
   * selection is the case that could move, because each layer has a hash
   * channel; layer 0 must keep the Operation's own. The old rule is written out
   * here by hand -- `hash(seed, opId:selection, x, y, salt) < density` -- since
   * the engine no longer takes the old shape.
   */
  it("draws a migrated random selection exactly as the old one-object selection did", () => {
    const file = older(5) as unknown as TilesetFile;
    const op = { ...(file.config.operations[0] as unknown as Record<string, unknown>), salt: 7, selection: { type: "random", density: 0.4 } };
    const before = { ...file, config: { ...file.config, rows: 6, columns: 9, operations: [op] } };
    const after = migrated(before) as unknown as TilesetFile;

    const painted = generate(after.config, "sunset-3").cells.map((c) => c.tileId !== null);
    const seed = stage1("sunset-3");
    const expected: boolean[] = [];
    for (let y = 0; y < 6; y++) {
      for (let x = 0; x < 9; x++) expected.push(hash(seed, selectionChannel("op1"), x, y, 7) < 0.4);
    }
    expect(painted).toEqual(expected);
    // Not vacuous: some cells in, some out.
    expect(painted.some(Boolean)).toBe(true);
    expect(painted.every(Boolean)).toBe(false);
  });

  it("leaves a selection that is not an object for validate() to report", () => {
    const file = current();
    const ops = [null, { id: "x" }, { id: "y", selection: "rect" }, { id: "z", selection: [{ type: "all" }] }];
    const after = migrated({ ...file, schemaVersion: 5, config: { ...file.config, operations: ops } });
    expect((after.config as { operations: unknown[] }).operations).toEqual(ops);
    for (const config of [undefined, null, 3, []]) {
      const before = { ...file, schemaVersion: 5, config };
      // Through 6 -> 7 as well, which touches nothing but the version.
      expect(migrated(before)).toEqual({ ...before, schemaVersion: 7 });
    }
  });

  it("does not mutate its input", () => {
    const before = older(5);
    const snapshot = structuredClone(before);
    migrated(before);
    expect(before).toEqual(snapshot);
  });
});

describe("migrate — the v6 → v7 path", () => {
  /**
   * B-041/B-042 added the optional `decoration` block. A v6 file has none, and
   * the row only bumps the version: 2 -> 3's case, for the same reason.
   */
  it("changes nothing but the version number", () => {
    const before = older(6);
    const outcome = migrate(before);
    if (outcome.kind !== "migrated") throw new Error("expected a migration");
    expect(outcome.steps.map((s) => [s.from, s.to])).toEqual([[6, 7]]);
    expect(outcome.file).toEqual(current());
    expect(validate(outcome.file)).toEqual([]);
  });

  it("keeps a decoration block it meets, and anything else, untouched", () => {
    // A v6 file could not legally hold one; migrate() runs before validate()
    // and assumes nothing, so it passes through for validate() to judge.
    const decoration = { maxColumns: 12, anchor: "top-right" };
    const outcome = migrate({ ...older(6), decoration });
    if (outcome.kind !== "migrated") throw new Error("expected a migration");
    expect(outcome.file).toEqual({ ...current(), decoration });
    expect(validate(outcome.file)).toEqual([]);
  });

  it("does not mutate its input", () => {
    const before = older(6);
    const snapshot = structuredClone(before);
    migrate(before);
    expect(before).toEqual(snapshot);
  });
});

describe("migrate — the other three outcomes", () => {
  it("reports a current file as current, and touches nothing", () => {
    expect(migrate(current())).toEqual({ kind: "current" });
  });

  /**
   * `09` §12.4's case, and the **only** one where *update the editor, not the
   * file* is the right advice. Firing that message on an older file was the
   * defect this module fixes.
   */
  it("reports a newer file as newer", () => {
    const newer = SCHEMA_VERSION + 1;
    expect(migrate({ ...current(), schemaVersion: newer })).toEqual({ kind: "newer", declared: newer });
  });

  it("reports an absent or non-integer version as unrecognized", () => {
    const { schemaVersion: _drop, ...bare } = current();
    expect(migrate(bare).kind).toBe("unrecognized");
    // `"2"` is not `2`: §5.2 makes an integer a JSON number, and accepting the
    // string would be the coercion this module keeps out of `validate()`.
    expect(migrate({ ...current(), schemaVersion: "2" }).kind).toBe("unrecognized");
    expect(migrate({ ...current(), schemaVersion: 1.5 }).kind).toBe("unrecognized");
  });

  /** A past version with no row is a refusal, never a silent skip. */
  it("reports an unreachable past version as unrecognized", () => {
    expect(migrate({ ...current(), schemaVersion: 0 })).toEqual({ kind: "unrecognized", declared: 0 });
    expect(migrate({ ...current(), schemaVersion: -3 }).kind).toBe("unrecognized");
  });

  it("survives a value that is not an object at all", () => {
    expect(migrate(null).kind).toBe("unrecognized");
    expect(migrate([]).kind).toBe("unrecognized");
    expect(migrate("{}").kind).toBe("unrecognized");
  });
});

describe("the table is well-formed — 06 §4.5", () => {
  /** So a future row cannot be added inconsistently and go unnoticed. */
  it("is adjacent, ascending, and terminates at SCHEMA_VERSION", () => {
    expect(MIGRATIONS.length).toBeGreaterThan(0);
    for (const step of MIGRATIONS) expect(step.to).toBe(step.from + 1);
    MIGRATIONS.forEach((step, i) => {
      if (i > 0) expect(step.from).toBe(MIGRATIONS[i - 1]!.to);
    });
    expect(MIGRATIONS[0]!.from).toBe(1);
    expect(MIGRATIONS[MIGRATIONS.length - 1]!.to).toBe(SCHEMA_VERSION);
  });

  it("carries a note on every row — a no-op row still says so", () => {
    for (const step of MIGRATIONS) expect(step.note.length).toBeGreaterThan(0);
  });

  /** Every reachable past version has a path to the present. */
  it("reaches the current version from every version it names", () => {
    for (const step of MIGRATIONS) {
      const outcome = migrate({ ...current(), schemaVersion: step.from });
      expect(outcome.kind).toBe("migrated");
      if (outcome.kind !== "migrated") continue;
      expect((outcome.file as TilesetFile).schemaVersion).toBe(SCHEMA_VERSION);
    }
  });
});
