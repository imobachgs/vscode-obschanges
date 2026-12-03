import * as assert from "node:assert";
import { tryLoadParser } from "../../src/loader";
import { parse, parser, SAMPLE } from "./helpers";

describe("parser", () => {
  it("loads the WASM grammar and parses a changes file without errors", async () => {
    const tree = await parse(SAMPLE);
    assert.strictEqual(tree.rootNode.type, "source_file");
    assert.strictEqual(tree.rootNode.hasError, false);
    assert.strictEqual(tree.rootNode.namedChildren.filter((n) => n.type === "change").length, 2);
  });

  describe("incremental reparse", () => {
    it("matches a full parse, including multi-byte text", async () => {
      // `parser()` is the shared ParserService, loaded with the real grammar WASM. It caches the
      // last text and tree of every document under a key (in the extension, the document URI).
      const p = await parser();

      // The 🎉 takes two UTF-16 code units, so every offset after it differs from a character
      // count. Offsets must be in UTF-16 units, as VS Code's `rangeOffset` is.
      const before = SAMPLE.replace("Jane Doe", "Jáne Dœ 🎉");

      // Version 1 of the document: nothing cached yet, so this is a full parse.
      const key = "incremental";
      p.update(key, 1, before);

      // Version 2 is the result of two edits made at once, as in VS Code's `contentChanges`.
      // Both offsets refer to the text *before* any edit:
      //   - insert a new item before "- Second item" (first entry), and
      //   - replace the 15 characters of "Initial version" (second entry).
      const a = before.indexOf("Initial version");
      const b = before.indexOf("- Second item");
      const after =
        before.slice(0, b) + "- Brand new bsc#1\n" + before.slice(b, a) + "Ünïcode first" + before.slice(a + 15);

      // Same key and a new version: the service applies the edits to the cached tree (from the
      // end backwards, so the first offset stays valid), checks that they reproduce `after`, and
      // reparses reusing the unchanged parts of the old tree.
      const incremental = p.update(key, 2, after, [
        { startIndex: b, oldEndIndex: b, newText: "- Brand new bsc#1\n" },
        { startIndex: a, oldEndIndex: a + 15, newText: "Ünïcode first" },
      ]);

      // Reference result: a different key has nothing cached, so it is a plain full parse.
      const full = p.update("full", 1, after);

      // Both trees must have the same shape, and the edited document must still be valid.
      assert.strictEqual(incremental.rootNode.toString(), full.rootNode.toString());
      assert.strictEqual(incremental.rootNode.hasError, false);
    });

    it("falls back to a full parse when the edits do not explain the new text", async () => {
      const p = await parser();
      p.update("mismatch", 1, SAMPLE);
      const tree = p.update("mismatch", 2, SAMPLE + "\n", [{ startIndex: 0, oldEndIndex: 0, newText: "x" }]);
      assert.strictEqual(tree.rootNode.endIndex, (SAMPLE + "\n").length);
    });
  });

  describe("load failure", () => {
    it("reports one message and returns nothing when the grammar is missing", async () => {
      const messages: string[] = [];
      const result = await tryLoadParser("/nonexistent/extension/dir", (m) => messages.push(m));
      assert.strictEqual(result, undefined);
      assert.strictEqual(messages.length, 1);
      assert.match(messages[0], /could not load the grammar/);
    });
  });
});
