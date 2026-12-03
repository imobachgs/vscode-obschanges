import * as path from "node:path";
import { runTests } from "@vscode/test-electron";

async function main() {
  const root = path.resolve(__dirname, "../../..");
  await runTests({
    // OBSCHANGES_EXTENSION_DIR points at an unpacked .vsix (its `extension/` folder), to run the
    // same tests against the packaged extension instead of the working tree.
    extensionDevelopmentPath: process.env.OBSCHANGES_EXTENSION_DIR ?? root,
    extensionTestsPath: path.resolve(__dirname, "suite/index"),
    // A scratch profile, so the user's own settings and extensions do not interfere.
    launchArgs: ["--disable-extensions", "--disable-workspace-trust", "--skip-welcome"],
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
