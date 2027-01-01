// Run with `node --test scripts/` (the root `pnpm test` does).
//
// No text a user can read cites the archived specification.
//
// The source carries about 1,200 citations of the form `07` §6.4 and **R8**. They are kept on
// purpose, in comments, where they say which rule the code obeys (`CLAUDE.md`). In a *string* they
// reach a person: "(09 §11.1, E14)" ended an "Export failed" message, and the document it names is
// archived outside the repository, so the reader could not follow it. The improvement plan's
// Phase 0, block 3 moved each of those to a comment on the same statement. This test is what keeps
// one from coming back, since a citation in a message reads as diligence to whoever writes it.
//
// **What is read:** every string and template literal in the editor's source, in the script of
// every editor component, and in the component's markup outside its comments. From the package,
// only `validate.ts` and `migrate.ts`: their messages and notes are the ones the editor shows
// ("Import refused", the notice after an older file is upgraded).
//
// **What is not:** the rest of the package. Six of its messages still cite the specification
// (`render/provider.ts`, `registry/registry.ts`, `render/model.ts`, `registry/sources.ts`). A
// developer meets them in a console, not a user in a notice; they were outside that block's brief.
// Widen `PACKAGE_FILES` when they are reworded.
//
// The TypeScript parser, not a regular expression over the text: most citations are in comments,
// and telling a comment from a string by pattern is what a parser is for.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import ts from "typescript";

const root = resolve(import.meta.dirname, "..");
const EDITOR = join(root, "apps/editor/src");
const PACKAGE_FILES = ["packages/tileset/src/validate.ts", "packages/tileset/src/migrate.ts"];

/** What a citation looks like, as this project writes them. */
const CITATIONS = [
  { what: "a section sign", pattern: /§/ },
  { what: "an ADR", pattern: /\bADR-\d/ },
  // "(06 C2)", "05 X7", "09 §15": a document's two-digit number, then a rule or a section.
  { what: "a document number", pattern: /\b0\d (?:[A-Z]\d|§)/ },
  // **E14**, R3, S10, Q8: one capital and one or two digits, standing alone.
  { what: "an invariant id", pattern: /(?<![\w-])[A-Z]\d{1,2}(?![\w-])/ },
  { what: "a specification file", pattern: /\b0\d-[a-z-]+\.md\b/ },
];

/** Every file under `dir` whose name `keep` accepts. */
function files(dir, keep) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return files(path, keep);
    return keep(entry.name) ? [path] : [];
  });
}

/** The text of every string and template literal in `source`, with its line. */
function literals(source, name) {
  const file = ts.createSourceFile(name, source, ts.ScriptTarget.Latest, true);
  const out = [];
  const visit = (node) => {
    if (
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node)
    ) {
      out.push({ text: node.text, line: file.getLineAndCharacterOfPosition(node.getStart()).line + 1 });
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return out;
}

/** `text` with every character of each match of `pattern` made a space, so line numbers hold. */
const blank = (text, pattern) => text.replace(pattern, (match) => match.replace(/[^\n]/g, " "));

/** A component's script, and its markup without comments, script or style. */
function parts(source) {
  const script = [...source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)];
  let markup = blank(source, /<!--[\s\S]*?-->/g);
  markup = blank(markup, /<script\b[^>]*>[\s\S]*?<\/script>/g);
  markup = blank(markup, /<style\b[^>]*>[\s\S]*?<\/style>/g);
  // An SVG path's data, which may hold `{…}` and so is not caught by `PATH_DATA`.
  markup = blank(markup, /\bd="[^"]*"/g);
  return {
    scripts: script.map((m) => ({
      text: m[1],
      // The line the script's text starts on, to add to a literal's own.
      offset: source.slice(0, m.index + m[0].indexOf(m[1])).split("\n").length - 1,
    })),
    markup,
  };
}

/**
 * SVG path data (`icons.ts`): "M12 5v14" is a move and a line, not rule M12. Nothing but path
 * commands and numbers, so no sentence is let through by it.
 */
const PATH_DATA = /^[MmLlHhVvCcSsQqTtAaZz\d\s.,-]+$/;

/** Every citation found in `texts`, as "path:line what: text". */
function found(path, texts) {
  const out = [];
  for (const { text, line } of texts) {
    if (PATH_DATA.test(text)) continue;
    for (const { what, pattern } of CITATIONS) {
      if (pattern.test(text)) out.push(`${relative(root, path)}:${line} ${what}: ${text.trim().slice(0, 90)}`);
    }
  }
  return out;
}

test("no string in the editor's source cites the specification", () => {
  const hits = files(EDITOR, (name) => name.endsWith(".ts") && !name.endsWith(".test.ts")).flatMap((path) =>
    found(path, literals(readFileSync(path, "utf8"), path)),
  );
  assert.deepEqual(hits, []);
});

test("no component of the editor cites the specification, in its script's strings or in its markup", () => {
  const hits = files(EDITOR, (name) => name.endsWith(".svelte")).flatMap((path) => {
    const { scripts, markup } = parts(readFileSync(path, "utf8"));
    const inScripts = scripts.flatMap(({ text, offset }) =>
      literals(text, `${path}.ts`).map((literal) => ({ text: literal.text, line: literal.line + offset })),
    );
    // Markup is read a line at a time: its text is what the page shows.
    const inMarkup = markup.split("\n").map((text, i) => ({ text, line: i + 1 }));
    return found(path, [...inScripts, ...inMarkup]);
  });
  assert.deepEqual(hits, []);
});

test("no message from validate() and no migration note cites the specification", () => {
  const hits = PACKAGE_FILES.flatMap((path) => found(join(root, path), literals(read(path), path)));
  assert.deepEqual(hits, []);
});

test("the search finds a citation when there is one", () => {
  const source = 'throw new Error(`${id} has no meta.src (09 §11.1, E14).`); // **R3** in a comment is fine\n';
  const hits = found(join(root, "x.ts"), literals(source, "x.ts"));
  assert.equal(hits.length, 3, hits.join("\n"));
  assert.deepEqual(found(join(root, "y.ts"), literals("const a = 1; // `07` §4.4, **E14**\n", "y.ts")), []);
  const component = parts("<!-- §12.4, **C6** -->\n<p>Read E14 first</p>\n");
  assert.deepEqual(
    found(join(root, "z.svelte"), component.markup.split("\n").map((text, i) => ({ text, line: i + 1 }))),
    ["z.svelte:2 an invariant id: <p>Read E14 first</p>"],
  );
});

function read(path) {
  return readFileSync(join(root, path), "utf8");
}
