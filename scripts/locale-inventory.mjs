/** Enumerate literal display strings in fixed-domain catalogs for translation review. */
import fs from "node:fs";
import ts from "typescript";

const groups = {
  recipe: {
    files: ["src/lib/ai/demo-recipes.ts"],
    fields: ["name", "dishName", "hint", "categoryLabel", "tag", "summary",
      "displayQuantity", "unit", "role", "title", "instruction", "ratioHint", "cookingTip", "purchaseQuery"],
  },
  medical: {
    files: ["src/lib/medical/conditions.ts", "src/lib/medical/medications.ts", "src/lib/medical/rules.ts"],
    fields: ["name", "shortName", "title", "summary", "keyLimits", "keyThreshold",
      "examples", "usedFor", "mechanism", "actionableAdvice", "ratioHint", "cookingTip"],
  },
  scanner: {
    files: ["src/lib/medical/additives.ts"],
    fields: ["title", "mechanism", "advice"],
  },
};

const vietnamese = /[\u00c0-\u024f\u1e00-\u1eff]/;
function literalStrings(node) {
  if (ts.isStringLiteralLike(node)) return [node.text];
  return ts.isArrayLiteralExpression(node) ? node.elements.flatMap(literalStrings) : [];
}

export function inventory() {
  return Object.fromEntries(Object.entries(groups).map(([group, { files, fields }]) => {
    const values = new Set();
    for (const file of files) {
      const tree = ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
      function visit(node) {
        if ((ts.isPropertyAssignment(node) && fields.includes(node.name.getText(tree).replace(/["']/g, ""))) ||
            (ts.isVariableDeclaration(node) && node.name.getText(tree) === "MEDICAL_DISCLAIMER")) {
          for (const value of literalStrings(node.initializer)) {
            if (vietnamese.test(value)) values.add(value);
          }
        }
        ts.forEachChild(node, visit);
      }
      visit(tree);
    }
    return [group, [...values].sort()];
  }));
}

if (process.argv[1]?.endsWith("locale-inventory.mjs")) {
  const directory = "artifacts/manager/locale";
  fs.mkdirSync(directory, { recursive: true });
  for (const [group, values] of Object.entries(inventory())) {
    fs.writeFileSync(directory + "/" + group + ".json", JSON.stringify(values, null, 2) + "\n");
    console.log(group, values.length);
  }
}
