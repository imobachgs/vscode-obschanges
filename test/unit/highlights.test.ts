import * as assert from "node:assert";
import { computeTokens, type Token } from "../../src/highlights";
import { SEP, parse, parser } from "./helpers";

async function tokensOf(text: string, highlightReferences = true) {
  const tree = await parse(text);
  const p = await parser();
  const tokens = computeTokens(p.highlights, tree, text, { highlightReferences });
  return {
    tokens,
    /** The token covering exactly `snippet` (first occurrence), as `type[+modifiers]`. */
    role(snippet: string): string | undefined {
      const start = text.indexOf(snippet);
      const t = tokens.find((x: Token) => x.start === start && x.end === start + snippet.length);
      return t && [t.type, ...t.modifiers].join("+");
    },
    covered(snippet: string): boolean {
      const start = text.indexOf(snippet);
      return tokens.some((x: Token) => x.start < start + snippet.length && x.end > start);
    },
  };
}

const DOC = `${SEP}
Wed Dec  2 07:06:28 UTC 2026 - Jane Doe <jane@example.com>

- Fix bsc#12345
- Update to version 1.2
  plain continuation
`;

describe("highlighting roles (spec table)", () => {
  it("maps every role to a standard semantic token type", async () => {
    const t = await tokensOf(DOC);
    assert.strictEqual(t.role(SEP), "operator", "separator → delimiter");
    const dash = DOC.indexOf(" - Jane") + 1;
    assert.ok(t.tokens.some((x) => x.start === dash && x.end === dash + 1 && x.type === "operator"), "header dash");
    assert.strictEqual(t.role("Wed"), "variable+readonly", "dow → constant");
    assert.strictEqual(t.role("Dec"), "variable+readonly", "month → constant");
    assert.strictEqual(t.role("UTC"), "variable+readonly", "tz → constant");
    assert.strictEqual(t.role("07:06:28"), "number", "time → number");
    assert.strictEqual(t.role("2026"), "number", "year → number");
    const dom = DOC.indexOf("Dec  2") + 5;
    assert.ok(t.tokens.some((x) => x.start === dom && x.end === dom + 1 && x.type === "number"), "dom → number");
    assert.strictEqual(t.role("Jane Doe"), "function", "name");
    assert.strictEqual(t.role("<jane@example.com>"), "comment+documentation", "email");
    const bullet = DOC.indexOf("- Fix");
    assert.ok(t.tokens.some((x) => x.start === bullet && x.type === "keyword"), "bullet → keyword");
    assert.strictEqual(t.role("bsc#12345"), "string", "reference");
  });

  it("only produces standard token types and modifiers", async () => {
    const t = await tokensOf(DOC);
    const types = new Set(t.tokens.map((x) => x.type));
    for (const type of types) {
      assert.ok(["operator", "variable", "number", "function", "comment", "keyword", "string"].includes(type));
    }
  });

  it("does not style item prose or continuation lines", async () => {
    const t = await tokensOf(DOC);
    assert.strictEqual(t.covered("Update to version 1.2"), false);
    assert.strictEqual(t.covered("plain continuation"), false);
    assert.strictEqual(t.covered("Fix"), false);
  });

  it("does not include line breaks or trailing blanks in tokens", async () => {
    const text = `${SEP}   \nWed Dec  2 07:06:28 UTC 2026 - Jane Doe <jane@example.com>  \n`;
    const t = await tokensOf(text);
    for (const tok of t.tokens) assert.ok(!/\s$/.test(text.slice(tok.start, tok.end)), JSON.stringify(tok));
  });

  it("emits no reference tokens when reference highlighting is off", async () => {
    const t = await tokensOf(DOC, false);
    assert.strictEqual(t.role("bsc#12345"), undefined);
    assert.ok(t.tokens.every((x) => x.type !== "string"));
    assert.ok(t.tokens.length > 0, "other roles remain");
  });
});
