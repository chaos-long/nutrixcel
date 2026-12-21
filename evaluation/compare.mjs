import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
const baseline = "d23b039aed6045556d33ec64f9a4f584e7c9b0d1";
const blindData = readFileSync(join(root, "evaluation/blind.json"), "utf8");
const blindHash = createHash("sha256").update(blindData).digest("hex");
if (blindHash !== "2ae78c2019e14c61fab3110cff30521250d2ed23cc67a719a0d5e2b88049ca0b") {
  throw new Error("The frozen allergy label set has changed.");
}
const files = [
  "src/lib/utils.ts", "src/lib/ai/schemas.ts", "src/lib/medical/additives.ts",
  "src/lib/medical/conditions.ts", "src/lib/medical/medications.ts", "src/lib/medical/rules.ts",
  "src/lib/medical/guardrail-engine.ts", "src/lib/medical/label-scanner.ts",
  "evaluation/cases.ts", "evaluation/measure.ts",
];

// Both snapshots use the same scoring code, fixtures, compiler and local dependencies.
const scratch = mkdtempSync(join(tmpdir(), "nutrixcel-"));
function run(variant) {
  for (const file of files) {
    const source = variant === "baseline" && file.startsWith("src/")
      ? execFileSync("git", ["show", `${baseline}:${file}`], { cwd: root, encoding: "utf8" })
      : readFileSync(join(root, file), "utf8");
    const target = join(scratch, variant, file.replace(/\.ts$/, ".js"));
    const src = relative(dirname(target), join(scratch, variant, "src")).replaceAll("\\", "/");
    const { outputText } = ts.transpileModule(source.replaceAll('"@/', `"${src}/`), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    });
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, outputText);
  }
  const require = createRequire(import.meta.url);
  const { measure, measureAllergyLabels } = require(join(scratch, variant, "evaluation/measure.js"));
  return { ...measure(), allergyLabels: measureAllergyLabels(JSON.parse(blindData)) };
}

try {
  symlinkSync(join(root, "node_modules"), join(scratch, "node_modules"), "junction");
  console.log(JSON.stringify({ baselineCommit: baseline, blindHash, baseline: run("baseline"), workingTree: run("workingTree") }, null, 2));
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
