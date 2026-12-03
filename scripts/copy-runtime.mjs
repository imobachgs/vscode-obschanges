// Copies the web-tree-sitter runtime WASM next to the grammar WASM. It is not committed, since it
// is a copy of a file from node_modules.
import { copyFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
mkdirSync(join(root, "parsers"), { recursive: true });
copyFileSync(
  join(root, "node_modules", "web-tree-sitter", "web-tree-sitter.wasm"),
  join(root, "parsers", "web-tree-sitter.wasm"),
);
