import fs from "node:fs";
import ts from "typescript";
import { inventory } from "./locale-inventory.mjs";

let missingCount = 0;
for (const [group, strings] of Object.entries(inventory())) {
  const file = "src/lib/i18n/" + group + "-text.ts";
  const source = ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
  const entries = new Map();
  function visit(node) {
    if (ts.isPropertyAssignment(node) && ts.isStringLiteralLike(node.name) &&
        ts.isStringLiteralLike(node.initializer)) {
      const value = node.initializer.text.trim();
      if (value) entries.set(node.name.text, value);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  const missing = strings.filter(value => !entries.has(value));
  console.log(group + ":", strings.length - missing.length + "/" + strings.length);
  if (missing.length) {
    console.error(missing.map(text => JSON.stringify(text)).join("\n"));
    missingCount += missing.length;
  }
}
if (missingCount) process.exitCode = 1;
