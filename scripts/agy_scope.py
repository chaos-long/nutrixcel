"""Path policy shared by Antigravity's local pre-tool hook and patch importer."""
import json
from pathlib import Path
import sys

NEON = ("src/lib/ai/", "src/lib/medical/", "src/lib/client-api.ts",
        "src/lib/i18n/medical-text.ts", "src/lib/i18n/recipe-text.ts",
        "src/lib/i18n/scanner-text.ts", "src/lib/barcode/",
        "src/app/api/", "src/components/profile/", "src/app/scanner/", "src/app/profile/",
        "src/app/privacy/", "src/hooks/use-health-profile.tsx",
        "src/lib/medical/criteria.ts", "src/lib/medical/label-scanner.ts",
        "src/lib/medical/guardrail-engine.ts", "src/lib/medical/allergies.ts",
        "tests/label-scanner.test.ts", "tests/guardrail-engine.test.ts",
        "tests/criteria.test.ts", "tests/privacy-storage.test.ts",
        "e2e/profile.spec.ts", "e2e/consent.spec.ts", "e2e/criteria.spec.ts",
        "e2e/barcode.spec.ts", "tests/api-privacy.test.ts", "tests/dish-decomposer.test.ts",
        "tests/barcode.test.ts", "tests/localization-data.test.ts", "tests/ai-bilingual.test.ts")
HELIUM = ("src/lib/i18n/locale.tsx", "src/lib/i18n/text.ts", "src/lib/i18n/ui-text.ts",
          "src/lib/i18n/presentation.ts", "src/lib/i18n/demo-text.ts", "src/lib/nutrition/diary-storage.ts",
          "src/app/page.tsx", "src/app/globals.css", "src/app/layout.tsx",
          "src/app/page.module.css", "src/app/diary/", "src/app/medical-sources/",
          "src/app/demo/", "src/components/layout/", "src/components/analyzer/",
          "src/components/ui/", "src/components/shopping/", "src/lib/shopping/export-card-png.ts",
          "e2e/local.spec.ts", "e2e/recipes.spec.ts", "e2e/demo.spec.ts", "e2e/layout.spec.ts",
          "e2e/locale.spec.ts", "e2e/nutrition.spec.ts", "tests/locale.test.ts")
SCOPE = {"neon": NEON, "helium": HELIUM}
WORKER = ".agents/skills/poteto-mode/worker.md"
INVENTORIES = tuple(f"docs/plans/locale-{name}.json" for name in ("recipe", "medical", "scanner"))

COMMON = (WORKER, ".agents/skills/nutrixcel-mode/SKILL.md",
          ".agents/skills/blast-radius/SKILL.md", ".agents/skills/verify-nutrixcel/SKILL.md")
SKILLS = {role: (*COMMON, f".agents/skills/verify-nutrixcel/features/{doc}.md")
          for role, doc in (("neon", "scanner"), ("helium", "home"))}


def source(name):
    return (name in INVENTORIES or name in {WORKER, "docs/plans/de-slop.md", "docs/plans/nutrixcel-2.1.md", "package.json", "tsconfig.json"}
            or (name.startswith(("src/", "tests/", "e2e/"))
                and name.endswith((".ts", ".tsx", ".css"))))


def owned(name, role):
    return (name.endswith((".ts", ".tsx", ".css"))
            and any(name.startswith(part) if part.endswith("/") else name == part
                    for part in SCOPE[role]))


def target_path(root, args):
    value = args["Path"]
    if value.startswith('"'):
        value = json.loads(value)
    return root / value


def permitted(root, role, call):
    tool = call["name"]
    if tool == "finish":
        return True
    if tool not in {"read_file", "edit_file", "write_file"}:
        return False
    args = call["args"]
    target = target_path(root, args)
    if not target.is_relative_to(root) or target.resolve() != target:
        return False
    name = target.relative_to(root).as_posix()
    if name in SKILLS[role]:
        return tool == "read_file"
    if any(part.startswith(".") for part in target.relative_to(root).parts) and name != WORKER:
        return False
    return source(name) if tool == "read_file" else owned(name, role)


def read_log(root):
    log = root / ".agents/reads"
    return set(log.read_text().splitlines()) if log.is_file() else set()


def gate(root, role, event):
    call = event["toolCall"]
    if event["hookEventName"] == "PostToolUse":
        if (call["name"] == "read_file" and not event.get("error") and event.get("result")
                and permitted(root, role, call)):
            name = target_path(root, call["args"]).relative_to(root).as_posix()
            if name in SKILLS[role]:
                with (root / ".agents/reads").open("a") as log:
                    log.write(name + "\n")
        return {}
    if not permitted(root, role, call):
        return {"decision": "deny", "reason": "Use only local files in the assigned scope. No delegation."}
    if call["name"] in {"edit_file", "write_file"}:
        missing = sorted(set(SKILLS[role]) - read_log(root))
        if missing:
            return {"decision": "deny", "reason": "First read these guides with read_file: " + ", ".join(missing)}
    return {"decision": "allow"}


if __name__ == "__main__":
    try:
        result = gate(Path(__file__).resolve().parents[1], sys.argv[1], json.load(sys.stdin))
    except Exception:
        result = {"decision": "deny", "reason": "Invalid NutriXcel hook request"}
    print(json.dumps(result))
