import * as assert from "node:assert";
import { entryAt, findEntries, findReferences, nextEntryStart, previousEntryStart, referenceAt } from "../../src/entries";
import { SAMPLE, SEP, parse } from "./helpers";

describe("entries", () => {
  it("labels entries `<datetime> — <author name>` in file order", async () => {
    const entries = findEntries(await parse(SAMPLE), SAMPLE);
    assert.deepStrictEqual(
      entries.map((e) => e.label),
      ["Wed Dec  2 07:06:28 UTC 2026 — Jane Doe", "Tue Dec  1 10:00:00 UTC 2026 — John Roe"],
    );
  });

  it("labels an entry without an email by the name only", async () => {
    const text = `${SEP}\nWed Dec  2 07:06:28 UTC 2026 - Jane Doe\n`;
    assert.strictEqual(findEntries(await parse(text), text)[0].label, "Wed Dec  2 07:06:28 UTC 2026 — Jane Doe");
  });

  it("locates the datetime text exactly", async () => {
    const [first] = findEntries(await parse(SAMPLE), SAMPLE);
    assert.strictEqual(SAMPLE.slice(first.datetime!.start, first.datetime!.end), "Wed Dec  2 07:06:28 UTC 2026");
  });

  it("finds the entry containing an offset, and none before the first separator", async () => {
    const text = `preamble\n${SAMPLE}`;
    const entries = findEntries(await parse(text), text);
    const second = text.indexOf("Initial version");
    assert.strictEqual(entryAt(entries, second, text.length), entries[1]);
    assert.strictEqual(entryAt(entries, 3, text.length), undefined);
  });

  it("moves between entries", async () => {
    const entries = findEntries(await parse(SAMPLE), SAMPLE);
    const [a, b] = entries.map((e) => e.start);
    assert.strictEqual(nextEntryStart(entries, a + 10), b);
    assert.strictEqual(nextEntryStart(entries, b), undefined);
    assert.strictEqual(previousEntryStart(entries, b + 10), b);
    assert.strictEqual(previousEntryStart(entries, b), a);
    assert.strictEqual(previousEntryStart(entries, a), undefined);
  });

  it("finds references in items and continuation lines", async () => {
    const refs = findReferences(await parse(SAMPLE), SAMPLE);
    assert.deepStrictEqual(
      refs.map((r) => r.text),
      ["bsc#12345", "gh#agama-project/agama#42", "CVE-2024-12345", "jsc#PED-17039"],
    );
    const bsc = refs[0];
    assert.strictEqual(referenceAt(refs, bsc.start + 2), bsc);
    assert.strictEqual(referenceAt(refs, bsc.end), bsc);
    assert.strictEqual(referenceAt(refs, bsc.start - 2), undefined);
  });
});
