import * as assert from "node:assert";
import { execFileSync } from "node:child_process";
import { formatDatetime } from "../../src/datetime";

describe("formatDatetime", () => {
  const vectors: Array<[string, string]> = [
    ["2026-12-02T07:06:28Z", "Wed Dec  2 07:06:28 UTC 2026"],
    ["2026-12-15T07:06:28Z", "Tue Dec 15 07:06:28 UTC 2026"],
    ["2027-01-05T07:06:28Z", "Tue Jan  5 07:06:28 UTC 2027"],
  ];
  for (const [instant, expected] of vectors) {
    it(`${instant} → ${expected}`, () => {
      assert.strictEqual(formatDatetime(new Date(instant)), expected);
    });
  }

  it("is independent of the locale and timezone", () => {
    // Run the real code in a fresh process with a non-English locale and a far-away timezone.
    const out = execFileSync(
      process.execPath,
      [
        "--import",
        "tsx",
        "-e",
        `import { formatDatetime } from "./src/datetime.ts"; console.log(formatDatetime(new Date("2026-12-02T07:06:28Z")));`,
      ],
      {
        cwd: `${__dirname}/../..`,
        env: { ...process.env, TZ: "Pacific/Auckland", LANG: "de_DE.UTF-8", LC_ALL: "de_DE.UTF-8" },
        encoding: "utf8",
      },
    );
    assert.strictEqual(out.trim(), "Wed Dec  2 07:06:28 UTC 2026");
  });

  it("uses UTC fields near midnight", () => {
    assert.strictEqual(formatDatetime(new Date("2026-12-31T23:59:59Z")), "Thu Dec 31 23:59:59 UTC 2026");
  });
});
