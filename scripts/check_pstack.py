"""Validate the local, pinned pstack documentation without using the network."""
import hashlib
import json
from pathlib import Path
import sys

SKILLS = frozenset({
    "automate-me", "poteto-mode", "reframe", "in-your-own-words", "swarm",
    "create-verification-skill", "blast-radius", "no-prose",
})
PIN = "37a77f767cd0a409a746e00bff005f6a9166d218"


def check(root):
    base = root / ".agents" / "skills"
    manifest = base / "pstack.lock.json"
    errors = []
    try:
        if base.is_symlink() or base.parent.is_symlink() or manifest.is_symlink():
            raise ValueError
        lock = json.loads(manifest.read_text(encoding="utf-8"))
        if lock["upstream"] != "cursor/plugins" or lock["revision"] != PIN:
            errors.append("Phiên bản pstack không khớp với bản đã duyệt.")
        files = lock["sha256"]
        if not isinstance(files, dict):
            raise ValueError
        guide = (root / "AGENTS.md").read_text(encoding="utf-8")
        for name in sorted(SKILLS):
            rel = f"{name}/SKILL.md"
            if rel not in files or f"(.agents/skills/{rel})" not in guide:
                errors.append(f"Thiếu cấu hình kích hoạt {name} trong AGENTS.md hoặc lock.")
        for rel, expected in files.items():
            parts = Path(rel).parts
            if not parts or ".." in parts or (rel != "PSTACK-LICENSE" and
                    (parts[0] not in SKILLS or not rel.endswith(".md"))):
                raise ValueError
            path = base / rel
            if path.resolve() != path:
                raise ValueError
            if not path.is_file() or path.stat().st_size > 1048576 or hashlib.sha256(path.read_bytes()).hexdigest() != expected:
                errors.append(f"Thiếu hoặc sai nội dung pstack — {rel}")
        if "PSTACK-LICENSE" not in files:
            errors.append("Thiếu giấy phép pstack.")
    except (KeyError, TypeError, ValueError, OSError, RuntimeError):
        errors.append("Không đọc được bộ pstack hoặc lock không hợp lệ.")
    return errors


if __name__ == "__main__":
    problems = check(Path(__file__).resolve().parents[1])
    if problems:
        sys.exit("\n".join(problems))
    print(f"Đạt {len(SKILLS)} skill pstack, phiên bản {PIN[:10]}.")
