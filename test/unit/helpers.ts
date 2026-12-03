import * as fs from "node:fs";
import * as path from "node:path";
import { ParserService } from "../../src/parser";

export const ROOT = path.resolve(__dirname, "../..");

let service: Promise<ParserService> | undefined;

/** The real parser, with the real grammar WASM, shared by all unit tests. */
export function parser(): Promise<ParserService> {
  service ??= ParserService.load(
    path.join(ROOT, "parsers"),
    fs.readFileSync(path.join(ROOT, "queries", "highlights.scm"), "utf8"),
  );
  return service;
}

let counter = 0;
export async function parse(text: string) {
  const p = await parser();
  return p.update(`test:${counter++}`, 1, text);
}

export const SEP = "-------------------------------------------------------------------";

export const SAMPLE = `${SEP}
Wed Dec  2 07:06:28 UTC 2026 - Jane Doe <jane@example.com>

- Update to version 1.2 (bsc#12345, gh#agama-project/agama#42)
  continued line with CVE-2024-12345
- Second item jsc#PED-17039

${SEP}
Tue Dec  1 10:00:00 UTC 2026 - John Roe <john@example.com>

- Initial version
`;
