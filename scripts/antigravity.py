#!/usr/bin/env python3
"""Supervised NutriXcel runs with shared concurrency control across Git worktrees."""
import argparse
import fcntl
import hashlib
import json
import os
import re
import subprocess as sp
import sys
import time
import threading
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

from agy_worker import (ROOT, MODELS, checkout, preflight, brief, execute, collect,
                        record, terminate, env)
from agy_scope import SKILLS

MAX_LIVE = 3
ZONE = ZoneInfo("Asia/Ho_Chi_Minh")
CHECKS = [
    ["python3", "scripts/check_pstack.py"], ["python3", "scripts/check_agent_models.py"],
    ["npm", "run", "lint"], ["npm", "run", "typecheck"], ["npm", "test"],
    ["npm", "run", "build"], ["npm", "run", "test:e2e"],
    ["npm", "run", "build:static"], ["npm", "run", "test:static"],
]


def live():
    count = 0
    for entry in Path("/proc").glob("[0-9]*"):
        try:
            if entry.stat().st_uid == os.getuid() and (entry / "comm").read_text().strip() == "agy":
                count += 1  # Include suspended and waiting sessions.
        except FileNotFoundError:
            continue
    return count


@contextmanager
def exclusive(path):
    with path.open("a") as f:
        try:
            fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise RuntimeError("A NutriXcel manager is already running") from None
        yield


def reserve(state, role, count, now):
    if count >= MAX_LIVE:
        raise RuntimeError("Three live Antigravity sessions")
    row = {"number": len(state["attempts"]) + 1, "role": role, "model": MODELS[role],
           "other_sessions": count, "started": now, "status": "reserved"}
    state["attempts"].append(row)
    return row


def verify(root, directory, cancelled):
    directory.mkdir(exist_ok=True, parents=True)
    failures = {}
    report = {}
    settings = {**env(), "NEXT_TELEMETRY_DISABLED": "1", "AI_PROVIDER": "demo", "NX_EVIDENCE": "1",
                "NX_TEST_PORT": os.environ.get("NX_TEST_PORT", "3107")}
    for i, cmd in enumerate(CHECKS):
        if cancelled():
            raise TimeoutError("Verification stopped")
        label = " ".join(cmd)
        if ((i == 6 and 5 in failures) or (i == 8 and 7 in failures)):
            report[label] = "blocked by build"
            continue
        print(label, flush=True)
        log = directory / f"{i}.log"
        with log.open("wb") as out:
            proc = sp.Popen(cmd, cwd=root, env=settings, stdout=out, stderr=sp.STDOUT, start_new_session=True)
            end = time.monotonic() + 900
            try:
                while proc.poll() is None:
                    if cancelled() or time.monotonic() >= end:
                        raise TimeoutError(label)
                    time.sleep(0.35)
            finally:
                terminate(proc)
        report[label] = proc.returncode
        if proc.returncode:
            contents = re.sub(r"\x1b\[[0-9;]*m", "", log.read_text(errors="replace"))
            failures[i] = label + "\n" + contents[-5000:]
        record(directory / "checks.json", report)
    return failures


def route(failures):
    text = "\n".join(failures.values())
    if {0, 1}.intersection(failures):
        raise RuntimeError("Project configuration needs manager review")
    if re.search(r"EADDRINUSE|already used|ENOSPC|SIGKILL|Executable doesn't exist", text):
        raise RuntimeError("Local infrastructure needs manager review")
    tasks = {}
    for index, failure in failures.items():
        roles = []
        if re.search(r"scanner|profile|privacy|criteria|consent|allerg|guardrail|ConditionSelector", failure, re.I):
            roles.append("neon")
        if not roles or re.search(r"local.spec|recipes.spec|demo.spec|/analyzer/|/layout/|globals.css|app/page.tsx|U0[1-5]", failure):
            roles.append("helium")
        for role in roles:
            tasks[role] = (tasks.get(role, "") + "\n" + failure)[-7500:]
    return tasks


class Manager:
    def __init__(self, root, common):
        self.root = root
        self.mutex = threading.Lock()
        self.file = common / "state.json"
        self.stop = common / "stop"
        self.state = json.loads(self.file.read_text()) if self.file.exists() else {}
        self.folder = root / "artifacts/manager"
        # Old reports keep their history. Deadlines no longer control dispatch.
        self.state.pop("until", None)

    def save(self, status):
        self.state["status"] = status
        record(self.file, self.state)
        record(self.folder / self.state["job"] / "report.json", self.state)

    def start(self, now):
        if self.state and self.state["status"] not in ("complete", "checks passed, awaiting visual review"):
            raise RuntimeError("Existing unfinished job. Use status or resume.")
        self.stop.unlink(missing_ok=True)
        self.state = {"job": now.strftime("%Y-%m-%d_%H%M%S_%f"), "root": str(self.root),
                      "attempts": [], "pending": {r: "" for r in MODELS}, "round": 0, "stalled": 0}
        self.save("ready")

    def accept(self):
        if self.state.get("root") != str(self.root) or self.state.get("status") != "checks passed, awaiting visual review":
            raise ValueError("Complete verification before accepting the result")
        folder = self.folder / self.state["job"]
        checks = folder / f"checks-{self.state['round']}"
        results = json.loads((checks / "checks.json").read_text())
        if results != {" ".join(cmd): 0 for cmd in CHECKS} or self.state["pending"]:
            raise ValueError("Unresolved work or incomplete checks")
        build = (self.root / ".next/BUILD_ID").read_text().strip()
        if not re.fullmatch(r"[A-Za-z0-9_-]+", build) or f"build {build}," not in (checks / "6.log").read_text():
            raise ValueError("Browser evidence does not match current build")
        rows = self.state["attempts"]
        self.state["summary"] = {
            "build": build, "checks": results, "calls": len(rows), "max_live": MAX_LIVE,
            "total_tokens": sum(r.get("usage", {}).get("total_tokens", 0) for r in rows),
            "missing_usage": [r["number"] for r in rows if "total_tokens" not in r.get("usage", {})],
            "finished": time.time(),
        }
        self.state.pop("last", None)
        self.save("complete")

    def worker(self, role, feedback):
        if self.stop.exists():
            raise InterruptedError("Stopped")
        with checkout(self.root, role) as (work, base):
            preflight(work, role)
            prompt = brief(self.root, work, role, feedback)
            with self.mutex:
                if self.stop.exists():
                    raise InterruptedError("Stopped during preflight")
                row = reserve(self.state, role, live(), time.time())
                folder = self.folder / self.state["job"] / str(row["number"])
                self.save("running")
            print(f"#{row['number']} {row['model']}", flush=True)
            try:
                info = execute(work, role, prompt, folder, self.stop.exists)
                with self.mutex:
                    row.update(info)
                    names = collect(self.root, work, base, role, folder, True)
                    if not names:
                        raise RuntimeError("No edits. Review response before retrying.")
                    row.update(files=names, status="integrated")
                    del self.state["pending"][role]
            except BaseException:
                with self.mutex:
                    row["status"] = "interrupted"
                    if not (folder / "changes.patch").exists():
                        collect(self.root, work, base, role, folder, False)
                raise
            finally:
                with self.mutex:
                    row["finished"] = time.time()
                    self.save("running")

    def dispatch(self):
        # One manager holds the cross-worktree lock. Each reserved worker starts
        # at most one agy process (including preflight) at any given moment.
        while self.state["pending"] and not self.stop.exists():
            free = MAX_LIVE - live()
            if free <= 0:
                self.save("waiting for slot")
                while not self.stop.exists() and live() >= MAX_LIVE:
                    time.sleep(1)
                continue
            batch = list(self.state["pending"].items())[:free]
            with ThreadPoolExecutor(max_workers=free) as pool:
                futures = [pool.submit(self.worker, *task) for task in batch]
                try:
                    for result in futures:
                        result.result()
                except BaseException:
                    self.stop.touch()
                    raise

    def run(self, step):
        while not self.stop.exists():
            self.dispatch()
            if self.stop.exists():
                break
            self.state["round"] += 1
            path = self.folder / self.state["job"] / f"checks-{self.state['round']}"
            self.save("verifying")
            errors = verify(self.root, path, self.stop.exists)
            self.state["failed"] = [CHECKS[n] for n in errors]
            if not errors:
                self.state["stalled"] = 0
                self.state.pop("last", None)
                self.save("checks passed, awaiting visual review")
                return
            key = hashlib.sha256(re.sub(r"\b\d+(?:\.\d+)?(?:ms|s)\b", "", str(errors)).encode()).hexdigest()
            self.state["stalled"] = self.state["stalled"] + 1 if key == self.state.get("last") else 0
            self.state["last"] = key
            self.state["pending"] = route(errors)
            self.save("stalled" if self.state["stalled"] >= 2 else "review failures")
            if step or self.state["stalled"] >= 2:
                return
        self.save("stopped")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=["dry-run", "run", "resume", "status", "stop", "accept"])
    parser.add_argument("--step", action="store_true", help="pause for review after one verification round")
    parser.add_argument("--feedback", type=Path, help="manager-reviewed JSON mapping roles to concrete failures")
    args = parser.parse_args()
    if args.feedback and args.command != "resume":
        parser.error("Only resume accepts --feedback")
    if args.command == "dry-run":
        print(json.dumps(dict(models=MODELS, guides=SKILLS, max_live=MAX_LIVE, steps=CHECKS), indent=2))
        return 0
    directory = sp.check_output(["git", "rev-parse", "--path-format=absolute", "--git-common-dir"],
                                cwd=ROOT, text=True).strip()
    common = Path(directory) / "nutrixcel-manager"
    common.mkdir(mode=0o700, exist_ok=True)
    if args.command == "status":
        print(json.dumps(Manager(ROOT, common).state, ensure_ascii=False, indent=2))
        return 0
    if args.command == "stop":
        (common / "stop").touch()
        return 0
    with exclusive(common / "job.lock"):
        job = Manager(ROOT, common)
        if args.command == "accept":
            job.accept()
            print(json.dumps(job.state["summary"], indent=2))
            return 0
        if args.command == "run":
            job.start(datetime.now(ZONE))
        else:
            if job.state.get("root") != str(ROOT):
                raise RuntimeError("Resume from the original worktree")
            if args.feedback:
                todo = json.loads(args.feedback.read_text())
                if not todo or not set(todo) <= MODELS.keys() or not all(
                        isinstance(v, str) and 0 < len(v.strip()) <= 8000 for v in todo.values()):
                    raise ValueError("Supply a role and a bounded description of the defect")
                job.state["pending"] = todo
                job.state["stalled"] = 0
                job.state.pop("last", None)
            job.stop.unlink(missing_ok=True)
        try:
            job.run(args.step)
        except BaseException as exc:
            job.save("quota exhausted" if str(exc) == "Quota exhausted" else "interrupted")
            raise
        print(job.state["status"])
        return 0 if job.state["status"].startswith("checks passed") else 1


if __name__ == "__main__":
    sys.exit(main())
