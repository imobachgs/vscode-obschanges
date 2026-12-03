// Bundles the extension (and, with --tests, the integration tests) with esbuild.
import { build, context } from "esbuild";
import { globSync } from "node:fs";
import "./scripts/copy-runtime.mjs";

const watch = process.argv.includes("--watch");
const tests = process.argv.includes("--tests");

const common = {
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node20",
  sourcemap: true,
  external: ["vscode"],
  // The ESM build of web-tree-sitter relies on import.meta.url, which does not exist in a CJS bundle.
  alias: { "web-tree-sitter": "./node_modules/web-tree-sitter/web-tree-sitter.cjs" },
  logLevel: "info",
};

const options = tests
  ? {
      ...common,
      // Test files are discovered at run time (suite/index.ts), so bundle each one separately.
      entryPoints: [
        "test/integration/run.ts",
        "test/integration/suite/index.ts",
        ...globSync("test/integration/suite/*.test.ts"),
      ],
      outbase: "test/integration",
      outdir: "out/test/integration",
    }
  : { ...common, entryPoints: ["src/extension.ts"], outfile: "dist/extension.js" };

if (watch) {
  const ctx = await context(options);
  await ctx.watch();
} else {
  await build(options);
}
