"""Check each local specialist's model and effort without making a model call."""
from pathlib import Path
import sys
import tomllib

TIERS = {
    ("gpt-6-luna", "low"): ("documentation-engineer",),
    ("gpt-6.2-sol", "medium"): (
        "frontend-engineer", "backend-engineer", "database-engineer",
        "ui-reviewer", "qa-engineer",
    ),
    ("gpt-6.3-astra", "high"): ("architect", "code-reviewer", "security-reviewer"),
}
ROLES = {name: pair for pair, names in TIERS.items() for name in names}


def check(root):
    directory = root / ".codex" / "agents"
    errors = []
    try:
        config = tomllib.loads((root / ".codex/config.toml").read_text(encoding="utf-8"))
        if config["agents"]["enabled"] is not False:
            errors.append("Phải tắt subagent Codex trong .codex/config.toml.")
    except (OSError, KeyError, TypeError, ValueError):
        errors.append("Không xác nhận được trạng thái tắt subagent Codex.")
    for name, (model, effort) in ROLES.items():
        path = directory / f"{name}.toml"
        try:
            if path.resolve() != path or path.stat().st_size > 1048576:
                raise ValueError
            role = tomllib.loads(path.read_text(encoding="utf-8"))
            if (role.get("name"), role.get("model"), role.get("model_reasoning_effort")) != (name, model, effort):
                errors.append(f"{name} — cần {model} ({effort}).")
        except (OSError, RuntimeError, ValueError):
            errors.append(f"{name} — không đọc được cấu hình vai trò.")
    return errors


if __name__ == "__main__":
    problems = check(Path(__file__).resolve().parents[1])
    if problems:
        sys.exit("\n".join(problems))
    print(f"Đạt {len(ROLES)} vai trò theo {len(TIERS)} nhóm model.")
