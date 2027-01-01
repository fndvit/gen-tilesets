import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SEEN_KEY } from "./tour.js";
import { COPY_LABELS, HIDE_KEY, PACKAGE_NAME, agentPrompt, copyText, hideStore } from "./export-next.js";

function memoryStorage(): Pick<Storage, "getItem" | "setItem"> & { items: Map<string, string> } {
  const items = new Map<string, string>();
  return { items, getItem: (k) => items.get(k) ?? null, setItem: (k, v) => void items.set(k, v) };
}

describe("hideStore", () => {
  it("is not hidden until set, then stays hidden (D-06 B)", () => {
    const storage = memoryStorage();
    const hide = hideStore(() => storage);
    expect(hide.get()).toBe(false);
    hide.set();
    expect(hide.get()).toBe(true);
    expect(storage.items.get(HIDE_KEY)).toBe("1");
    // A second store on the same storage is a reload.
    expect(hideStore(() => storage).get()).toBe(true);
  });

  it("has its own key, apart from the tour's", () => {
    expect(HIDE_KEY).not.toBe(SEEN_KEY);
    expect(HIDE_KEY.startsWith("gen-tilesets.editor.")).toBe(true);
  });

  it("reads a blocked store as not hidden, and never throws", () => {
    const blocked = hideStore(() => {
      throw new Error("SecurityError");
    });
    expect(blocked.get()).toBe(false);
    expect(() => blocked.set()).not.toThrow();
    const failing = hideStore(() => ({
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("quota");
      },
    }));
    expect(failing.get()).toBe(false);
    expect(() => failing.set()).not.toThrow();
  });
});

describe("copyText", () => {
  it("writes the text and says Copied", async () => {
    let written = "";
    const state = await copyText("abc", () => ({ writeText: async (t: string) => void (written = t) }));
    expect(state).toBe("copied");
    expect(written).toBe("abc");
    expect(COPY_LABELS[state]).toBe("Copied");
  });

  it("says it couldn't when there is no clipboard or it refuses, and never rejects", async () => {
    expect(await copyText("abc", () => undefined)).toBe("failed");
    expect(await copyText("abc", () => ({ writeText: () => Promise.reject(new Error("NotAllowedError")) }))).toBe("failed");
    expect(
      await copyText("abc", () => {
        throw new Error("no navigator");
      }),
    ).toBe("failed");
  });
});

describe("agentPrompt", () => {
  const pkg = JSON.parse(readFileSync(new URL("../../../packages/tileset/package.json", import.meta.url), "utf8"));
  const guide = "https://example.test/docs/guides/agents/";
  const prompt = agentPrompt({ version: "9.8.7", guide });
  const count = (text: string, part: string) => text.split(part).length - 1;

  it("names the package this repository publishes", () => {
    expect(PACKAGE_NAME).toBe(pkg.name);
    expect(count(prompt, PACKAGE_NAME)).toBe(1);
  });

  it("pins the version it is given, exactly, and no other", () => {
    expect(prompt).toContain("at exactly version 9.8.7.");
    expect(prompt.match(/\d+\.\d+\.\d+/g)).toEqual(["9.8.7"]);
  });

  it("sends the agent to the address it is given, once, and to no other", () => {
    expect(count(prompt, guide)).toBe(1);
    expect(prompt.match(/https?:\/\/\S+/g)).toEqual([guide]);
  });

  it("tells the agent to stop if it cannot open the page, since no agent knows the package", () => {
    expect(prompt).toContain("If you cannot open that page, tell me before you write any code.");
  });

  it("says what was exported, in the words the zip uses", () => {
    for (const name of ["tileset.zip", "tileset.json", "tiles/"]) expect(prompt, name).toContain(name);
  });

  it("holds no code: that is in the docs (decision 14)", () => {
    for (const sign of ["import ", "<script", "npm install", "```", "{", "}"]) expect(prompt, sign).not.toContain(sign);
  });

  it("is two paragraphs with no line break inside a sentence", () => {
    const paragraphs = prompt.split("\n\n");
    expect(paragraphs).toHaveLength(2);
    for (const paragraph of paragraphs) expect(paragraph).not.toContain("\n");
  });
});
