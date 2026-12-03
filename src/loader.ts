import * as fs from "node:fs";
import * as path from "node:path";
import { ParserService } from "./parser";

/**
 * Loads the parser service. A failure is reported exactly once through `report` and yields
 * `undefined`, so the caller can keep the editor usable without the parser-based features.
 */
export async function tryLoadParser(
  extensionDir: string,
  report: (message: string) => void,
): Promise<ParserService | undefined> {
  try {
    const highlights = fs.readFileSync(path.join(extensionDir, "queries", "highlights.scm"), "utf8");
    return await ParserService.load(path.join(extensionDir, "parsers"), highlights);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    report(`OBS Changes: could not load the grammar, features are disabled (${reason})`);
    return undefined;
  }
}
