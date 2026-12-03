import * as assert from "node:assert";
import { resolveReference, splitReference } from "../../src/references";

describe("resolveReference", () => {
  describe("syntax (spec 3.1)", () => {
    it("splits at the first #", () => {
      assert.deepStrictEqual(splitReference("jsc#PED-17039"), { prefix: "jsc", id: "PED-17039" });
      assert.deepStrictEqual(splitReference("gh#o/r#4"), { prefix: "gh", id: "o/r#4" });
    });
    it("uses the whole text as id for CVE", () => {
      assert.deepStrictEqual(splitReference("CVE-2024-12345"), { prefix: "CVE", id: "CVE-2024-12345" });
    });
  });

  describe("defaults (spec 3.5)", () => {
    const vectors: Array<[string, string | undefined]> = [
      ["bsc#12345", "https://bugzilla.suse.com/show_bug.cgi?id=12345"],
      ["boo#7", "https://bugzilla.opensuse.org/show_bug.cgi?id=7"],
      ["jsc#PED-17039", "https://jira.suse.com/browse/PED-17039"],
      ["gh#agama-project/agama#42", "https://github.com/agama-project/agama/issues/42"],
      ["CVE-2024-12345", "https://www.cve.org/CVERecord?id=CVE-2024-12345"],
      ["abc#111", undefined],
      ["bnc#1", undefined],
      ["fate#1", undefined],
    ];
    for (const [reference, expected] of vectors) {
      it(`${reference} → ${expected ?? "nothing"}`, () => {
        assert.strictEqual(resolveReference(reference), expected);
      });
    }

    it("does not resolve a malformed gh reference", () => {
      assert.strictEqual(resolveReference("gh#42"), undefined);
    });
  });

  describe("user mappings", () => {
    it("adds a new prefix", () => {
      const map = { abc: "https://tracker.example/{id}" };
      assert.strictEqual(resolveReference("abc#111", map), "https://tracker.example/111");
    });
    it("overrides a default", () => {
      const map = { bsc: "https://mine.example/{id}" };
      assert.strictEqual(resolveReference("bsc#12345", map), "https://mine.example/12345");
    });
    it("replaces every {id}", () => {
      assert.strictEqual(resolveReference("abc#1", { abc: "https://x/{id}/{id}" }), "https://x/1/1");
    });
    it("can map bnc, which has no default", () => {
      const map = { bnc: "https://bugzilla.novell.com/show_bug.cgi?id={id}" };
      assert.strictEqual(resolveReference("bnc#1", map), "https://bugzilla.novell.com/show_bug.cgi?id=1");
    });
    it("is case sensitive", () => {
      assert.strictEqual(resolveReference("ABC#1", { abc: "https://tracker.example/{id}" }), undefined);
    });
    it("ignores inherited object properties as prefixes", () => {
      assert.strictEqual(resolveReference("constructor#1", {}), undefined);
      assert.strictEqual(resolveReference("toString#1", {}), undefined);
    });
  });

  describe("invalid mappings", () => {
    it("resolve to nothing, are reported, and do not affect other references", () => {
      const reported: string[] = [];
      const map = { abc: 42, def: "https://d.example/{id}" };
      assert.strictEqual(resolveReference("abc#1", map, (p) => reported.push(p)), undefined);
      assert.deepStrictEqual(reported, ["abc"]);
      assert.strictEqual(resolveReference("def#1", map), "https://d.example/1");
      assert.strictEqual(resolveReference("bsc#1", map), "https://bugzilla.suse.com/show_bug.cgi?id=1");
    });
    it("do not fall back to the default of the same prefix", () => {
      assert.strictEqual(resolveReference("bsc#1", { bsc: null }), undefined);
    });
  });
});
