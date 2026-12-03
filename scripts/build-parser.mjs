// Builds the pinned tree-sitter-obschanges grammar to parsers/tree-sitter-obschanges.wasm and
// copies its highlights query to queries/highlights.scm.
//
// Needs the tree-sitter CLI and either emscripten (emcc), docker or podman in PATH.
//
// Set TREE_SITTER_OBSCHANGES_DIR to build from a local checkout instead of the pinned revision.
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const REPO = process.env.TREE_SITTER_OBSCHANGES_REPO ?? "https://github.com/imobachgs/tree-sitter-obschanges.git";
// The revision whose grammar the extension is built against. Bump it together with the
// web-tree-sitter dependency (the CLI that builds the WASM must match web-tree-sitter's ABI).
const REVISION = "9d21db2e1eb06f1b724816ce64e0479868e0d90b";

const root = resolve(import.meta.dirname, "..");
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: "inherit" });

let grammarDir = process.env.TREE_SITTER_OBSCHANGES_DIR;
let tmp;
if (grammarDir) {
  console.warn(`Building from ${grammarDir}, NOT from the pinned revision ${REVISION}`);
} else {
  tmp = mkdtempSync(join(tmpdir(), "tree-sitter-obschanges-"));
  grammarDir = join(tmp, "grammar");
  run("git", ["clone", "--quiet", REPO, grammarDir]);
  run("git", ["checkout", "--quiet", REVISION], grammarDir);
}

try {
  mkdirSync(join(root, "parsers"), { recursive: true });
  mkdirSync(join(root, "queries"), { recursive: true });
  const out = join(root, "parsers", "tree-sitter-obschanges.wasm");
  run("tree-sitter", ["build", "--wasm", "--output", out], grammarDir);
  if (!existsSync(out)) throw new Error(`${out} was not produced`);
  copyFileSync(join(grammarDir, "queries", "highlights.scm"), join(root, "queries", "highlights.scm"));
  console.log("Built parsers/tree-sitter-obschanges.wasm and queries/highlights.scm");
} finally {
  if (tmp) rmSync(tmp, { recursive: true, force: true });
}
