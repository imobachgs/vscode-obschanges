import * as assert from "node:assert";
import * as fs from "node:fs";
import * as path from "node:path";
import { ROOT } from "./helpers";

/** Every test title cited in docs/conformance.md must exist, so the checklist cannot rot. */
describe("conformance checklist", () => {
  const doc = fs.readFileSync(path.join(ROOT, "docs", "conformance.md"), "utf8");
  const sources = ["test/unit", "test/integration/suite"]
    .flatMap((dir) => fs.readdirSync(path.join(ROOT, dir)).map((f) => path.join(ROOT, dir, f)))
    .filter((f) => f.endsWith(".test.ts"))
    .map((f) => fs.readFileSync(f, "utf8"))
    .join("\n");

  it("covers the seven items of the specification", () => {
    const rows = doc.split("\n").filter((l) => /^\| [1-7] \|/.test(l));
    assert.strictEqual(rows.length, 7);
  });

  it("only cites tests that exist", () => {
    const cited = [...doc.matchAll(/`([^`]+)`/g)].map((m) => m[1]).filter((c) => /^[a-z]/.test(c) && c.includes(" "));
    assert.ok(cited.length >= 15);
    for (const title of cited) {
      if (/^(npm|Ctrl)/.test(title) || title === "formatDatetime") continue;
      assert.ok(sources.includes(title), `no test titled or containing: ${title}`);
    }
  });
});
