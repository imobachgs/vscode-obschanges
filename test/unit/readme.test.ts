import * as assert from "node:assert";
import * as fs from "node:fs";
import * as path from "node:path";
import { ROOT } from "./helpers";

const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));

describe("README", () => {
  it("states conformance to editor-behavior 1.0 and links to the specification", () => {
    assert.match(readme, /\]\(https:\/\/github\.com\/[^)]*docs\/editor-behavior\.md\)/);
    assert.match(readme, /specification, version 1\.0/);
  });

  it("recommends vscode-rpm-changes and vscode-bug-id", () => {
    assert.ok(readme.includes("https://github.com/lslezak/vscode-rpm-changes"));
    assert.ok(readme.includes("https://github.com/lslezak/vscode-bug-id"));
  });

  it("documents every command and setting of the manifest", () => {
    for (const { command } of manifest.contributes.commands) assert.ok(readme.includes(`\`${command}\``), command);
    for (const key of Object.keys(manifest.contributes.configuration.properties)) {
      assert.ok(readme.includes(`\`${key}\``), key);
    }
  });

  it("has a valid key binding example that only uses existing commands", () => {
    const block = /### Key bindings[\s\S]*?```json\n([\s\S]*?)```/.exec(readme);
    assert.ok(block, "key binding example");
    const bindings: Array<{ key: string; command: string }> = JSON.parse(block[1]);
    const commands = manifest.contributes.commands.map((c: { command: string }) => c.command);
    assert.ok(bindings.length > 0);
    for (const b of bindings) assert.ok(commands.includes(b.command), b.command);
  });

  it("has a valid references setting example", () => {
    const block = /```json\n(\{\n  "obschanges\.references"[\s\S]*?)```/.exec(readme);
    assert.ok(block);
    const example = JSON.parse(block[1])["obschanges.references"];
    for (const template of Object.values(example)) assert.match(template as string, /\{id\}/);
  });

  it("links only to well-formed URLs and in-page anchors that exist", () => {
    for (const [, target] of readme.matchAll(/\]\(([^)]+)\)/g)) {
      if (target.startsWith("#")) {
        assert.ok(new RegExp(`^#+ ${target.slice(1)}$`, "im").test(readme), target);
      } else {
        assert.doesNotThrow(() => new URL(target), target);
      }
    }
  });
});
