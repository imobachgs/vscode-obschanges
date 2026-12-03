import * as fs from "node:fs";
import * as path from "node:path";
import Mocha from "mocha";

export async function run(): Promise<void> {
  const mocha = new Mocha({ ui: "bdd", color: true, timeout: 30000 });
  const dir = __dirname;
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".test.js")).sort()) {
    mocha.addFile(path.join(dir, file));
  }
  await new Promise<void>((resolve, reject) =>
    mocha.run((failures) => (failures ? reject(new Error(`${failures} integration tests failed`)) : resolve())),
  );
}
