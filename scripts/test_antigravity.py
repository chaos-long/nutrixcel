"""Offline. No Gemini, provider keys or internet required."""
from datetime import datetime
from pathlib import Path
import json
import subprocess
import sys
import tempfile
import time
import threading
import unittest
from unittest.mock import patch
import antigravity as job
import agy_worker as worker
import agy_scope as scope


class Harness(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.dir = Path(tmp.name).resolve()
        self.root = self.dir / "src-copy"
        self.root.mkdir()
        self.work = self.dir / "work"
        (self.work / ".agents").mkdir(parents=True)

    def test_no_total_limit(self):
        state = {"attempts": []}
        for n in range(100):
            with self.assertRaises(RuntimeError):
                job.reserve(state, "neon", 3, n)
            job.reserve(state, "helium", 2, n)
        self.assertEqual(len(state["attempts"]), 100)

    def test_concurrent_slots_and_replacement(self):
        mgr = job.Manager(self.root, self.dir)
        mgr.start(datetime.now(job.ZONE))
        for existing in (0, 1, 2):
            active, peak, completed = existing, existing, []
            lock = threading.Lock()
            rendezvous = threading.Barrier(3 - existing, timeout=3)
            def fake(role, feedback):
                nonlocal active, peak
                with lock:
                    active += 1
                    peak = max(active, peak)
                rendezvous.wait()
                with lock:
                    del mgr.state["pending"][role]
                    active -= 1
                    completed.append(role)
            mgr.state["pending"] = {str(i): "" for i in range(12)}
            with patch.object(mgr, "worker", fake), patch.object(job, "live", return_value=existing):
                mgr.dispatch()
            self.assertEqual(peak, 3)
            self.assertEqual(len(set(completed)), 12)

    def test_full_capacity_waits_without_calling_cli(self):
        mgr = job.Manager(self.root, self.dir)
        mgr.start(datetime.now(job.ZONE))
        with patch.object(mgr, "worker") as call, patch.object(job, "live", return_value=3), \
                patch.object(job.time, "sleep", side_effect=lambda _: mgr.stop.touch()):
            mgr.dispatch()
            call.assert_not_called()
        self.assertEqual(mgr.state["status"], "waiting for slot")

    def test_lock_and_resume(self):
        when = datetime(2026, 12, 20, 23, 0, tzinfo=job.ZONE)
        lock = self.dir / "job.lock"
        with job.exclusive(lock):
            with self.assertRaises(RuntimeError), job.exclusive(lock):
                self.fail("duplicate manager started")
        mgr = job.Manager(self.root, self.dir)
        mgr.start(when)
        mgr.state["until"] = 1
        for _ in range(7):
            job.reserve(mgr.state, "neon", 0, when.timestamp())
        mgr.save("running")
        resumed = job.Manager(self.root, self.dir)
        with self.assertRaises(RuntimeError):
            resumed.start(when)
        self.assertNotIn("until", resumed.state)
        self.assertEqual(len(resumed.state["attempts"]), 7)
        job.reserve(resumed.state, "neon", 2, time.time())
        self.assertEqual(len(resumed.state["attempts"]), 8)
        resumed.stop.touch()
        resumed.run(step=False)
        self.assertEqual(resumed.state["status"], "stopped")

    def test_accept_current_build_only(self):
        mgr = job.Manager(self.root, self.dir)
        mgr.start(datetime.now(job.ZONE))
        with self.assertRaises(ValueError):
            mgr.accept()
        mgr.state.update(pending={}, status="checks passed, awaiting visual review")
        checks = mgr.folder / mgr.state["job"] / "checks-0"
        worker.record(checks / "checks.json", {" ".join(cmd): 0 for cmd in job.CHECKS})
        worker.write(self.root / ".next/BUILD_ID", b"current")
        worker.write(checks / "6.log", b"build previous, demo mode")
        with self.assertRaisesRegex(ValueError, "current build"):
            mgr.accept()
        worker.write(checks / "6.log", b"build current, demo mode")
        mgr.accept()
        self.assertEqual(mgr.state["status"], "complete")

    def test_scope(self):
        for tool in ("invoke_subagent", "define_subagent", "schedule", "run_command", "read_url_content"):
            self.assertFalse(scope.permitted(self.work, "neon", {"name": tool}))
        (self.work / "src").mkdir()
        (self.work / "src/app").symlink_to(self.root)
        for p in ("src/app/page.tsx", "/tmp/oops.ts", ".env", "../private.ts"):
            for action in ("read_file", "write_file"):
                self.assertFalse(scope.permitted(self.work, "helium", {"name": action, "args": {"Path": p}}))
        for name, _ in worker.files(worker.ROOT):
            self.assertLessEqual(sum(scope.owned(name, r) for r in scope.SCOPE), 1)

    def read_docs(self, role):
        for name in scope.SKILLS[role]:
            event = {"hookEventName": "PostToolUse", "result": "ok",
                     "toolCall": {"name": "read_file", "args": {"Path": str(self.work / name)}}}
            scope.gate(self.work, role, dict(event, error="cannot read"))
            self.assertNotIn(name, scope.read_log(self.work))
            scope.gate(self.work, role, event)

    def test_skill_gate(self):
        event = {"hookEventName": "PreToolUse",
                 "toolCall": {"name": "edit_file", "args": {"Path": "src/app/page.tsx"}}}
        self.assertEqual(scope.gate(self.work, "helium", event)["decision"], "deny")
        self.read_docs("helium")
        self.assertEqual(scope.gate(self.work, "helium", event)["decision"], "allow")
        self.assertEqual(scope.gate(self.work, "neon", event)["decision"], "deny")
        run = subprocess.run([sys.executable, scope.__file__, "neon"], input="{", text=True,
                             check=True, capture_output=True)
        self.assertEqual(json.loads(run.stdout)["decision"], "deny")

    def test_conflict_and_wrong_owner(self):
        name = "src/app/page.tsx"
        worker.write(self.root / name, b"before")
        worker.write(self.work / name, b"after")
        base = dict(worker.files(self.root))
        with self.assertRaisesRegex(ValueError, "out-of-scope"):
            worker.collect(self.root, self.work, base, "neon", self.dir, True)
        with self.assertRaisesRegex(ValueError, "Missing skill"):
            worker.collect(self.root, self.work, base, "helium", self.dir, True)
        self.read_docs("helium")
        worker.write(self.root / name, b"concurrent")
        with self.assertRaisesRegex(ValueError, "Concurrent"):
            worker.collect(self.root, self.work, base, "helium", self.dir, True)
        self.assertEqual((self.root / name).read_bytes(), b"concurrent")
        result = worker.collect(self.root, self.work, dict(worker.files(self.root)), "helium", self.dir, True)
        self.assertEqual(result, [name])

    def fake(self, after, idle_timeout=12):
        initial = {"event": "init", "init": {"agent": "nutrixcel-neon", "model": worker.MODELS["neon"]}}
        code = "import time,json,sys\nprint(" + repr(json.dumps(initial)) + ",flush=True)\n" + after
        return worker.execute(self.work, "neon", "offline", self.dir, lambda: False, idle_timeout=idle_timeout,
                              cli=[sys.executable, "-c", code])

    def test_definition_cannot_gain_tools(self):
        for role in scope.SCOPE:
            src = worker.ROOT / f".agents/agents/nutrixcel-{role}.md"
            worker.check_definition(src, role)
            copy = self.dir / "agent.md"
            copy.write_text(src.read_text().replace("  - read_file", "  - invoke_subagent"))
            with self.assertRaises(ValueError):
                worker.check_definition(copy, role)

    def test_real_hook_subprocess(self):
        import shutil
        hook = self.work / ".agents/agy_scope.py"
        shutil.copyfile(scope.__file__, hook)
        def invoke(payload):
            proc = subprocess.run([sys.executable, "-I", hook, "neon"], cwd=self.dir,
                                  input=json.dumps(payload), text=True, capture_output=True, check=True)
            return json.loads(proc.stdout)
        edit = {"hookEventName": "PreToolUse", "toolCall": {"name": "edit_file",
                "args": {"Path": "src/app/privacy/page.tsx"}}}
        self.assertEqual(invoke(edit)["decision"], "deny")
        for name in scope.SKILLS["neon"]:
            path = json.dumps(str(self.work / name))
            read = {"hookEventName": "PreToolUse", "toolCall": {"name": "read_file",
                    "args": {"Path": path}}}
            self.assertEqual(invoke(read)["decision"], "allow")
            self.assertEqual(invoke(dict(read, hookEventName="PostToolUse", result="ok")), {})
        self.assertEqual(invoke(edit)["decision"], "allow")
        self.assertEqual(invoke(dict(edit, toolCall={"name": "invoke_subagent"}))["decision"], "deny")

    def test_stream_skill_evidence(self):
        events = [{"event": "step_update", "step_update": {"state": "DONE", "tool_name": "read_file",
                   "tool_info": {"parameters": {"Path": json.dumps(str(self.work / name))}, "output": "ok"}}}
                  for name in scope.SKILLS["neon"]]
        events.append({"event": "result", "result": {"status": "SUCCESS"}})
        code = "for event in " + repr(events) + ": print(json.dumps(event))"
        self.assertEqual(self.fake(code)["confirmed_reads"], sorted(scope.SKILLS["neon"]))
        edit = {"event": "step_update", "step_update": {"state": "DONE", "tool_name": "edit_file"}}
        events.insert(-1, edit)
        code = "for event in " + repr(events) + ": print(json.dumps(event))"
        with self.assertRaisesRegex(ValueError, "scope hook"):
            self.fake(code)
        self.read_docs("neon")
        self.assertEqual(self.fake(code)["skills"], sorted(scope.SKILLS["neon"]))

    def test_fake_success(self):
        data = self.fake("""assert "--agent" in sys.argv and "--disable-slash-commands" in sys.argv
print(json.dumps({"event":"result","result":{"status":"SUCCESS","usage":{"total_tokens":17}}}))""")
        self.assertEqual(data["usage"]["total_tokens"], 17)
        self.assertIs(worker.SETTINGS["useG1Credits"], False)
        self.assertIn("command(*)", worker.SETTINGS["permissions"]["deny"])

    def test_fake_quota_and_subagent(self):
        with self.assertRaisesRegex(RuntimeError, "Quota"):
            self.fake('print(json.dumps({"event":"result","result":{"status":"ERROR","error":"Quota exceeded"}}))')
        with self.assertRaisesRegex(ValueError, "delegation"):
            self.fake('print(json.dumps({"event":"step_update","step_update":{"tool_name":"invoke_subagent"}}))')

    def test_fake_timeout(self):
        now = time.monotonic()
        with self.assertRaises(TimeoutError):
            self.fake("time.sleep(30)", idle_timeout=0.4)
        self.assertLess(time.monotonic() - now, 8)

    def test_repair_only_owner_stop_on_repeat(self):
        mgr = job.Manager(self.root, self.dir)
        mgr.start(datetime.now(job.ZONE))
        calls = []
        def fake(role, feedback):
            calls.append(role)
            del mgr.state["pending"][role]
        with patch.object(mgr, "worker", fake), patch.object(job, "live", return_value=2), \
                patch.object(job, "verify", return_value={6: "U03 local.spec.ts"}):
            mgr.run(step=False)
        self.assertEqual(calls, ["neon", "helium", "helium", "helium"])
        self.assertEqual(mgr.state["status"], "stalled")

    def test_dry_run_no_cli(self):
        with patch.object(sys, "argv", ["manager", "dry-run"]), patch("builtins.print"), \
                patch("subprocess.Popen", side_effect=AssertionError("process started")):
            self.assertEqual(job.main(), 0)


if __name__ == "__main__":
    unittest.main()
