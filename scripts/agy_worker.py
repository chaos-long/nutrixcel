"""Isolated Antigravity checkout, preflight and evidence. No model calls on import."""
import difflib
import json
import os
from pathlib import Path
import shlex
import shutil
import signal
import subprocess as sp
import tempfile
from contextlib import contextmanager

from agy_scope import SCOPE, SKILLS, WORKER, INVENTORIES, owned, read_log, source, target_path

MODELS = {"neon": "gemini-4-neon-medium", "helium": "gemini-helium-medium"}
SETTINGS = {"useG1Credits": False, "modelProvider": "",
            "permissions": {"deny": ["command(*)", "mcp(*)", "read_url(*)",
                                      "execute_url(*)", "download_url(*)"]}}
CLI = ["agy", "--no-server", "--settings", json.dumps(SETTINGS)]
ROOT = Path(__file__).resolve().parents[1]


def write(path, content):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as f:
        f.write(content)
        f.flush()
        os.fsync(f.fileno())
    os.replace(f.name, path)


def record(path, data):
    write(path, (json.dumps(data, ensure_ascii=False, indent=2) + "\n").encode())


def env():
    # Keep the CLI's existing sign-in. Never switch to API keys or forward application secrets.
    return {k: v for k, v in os.environ.items() if k in {
        "HOME", "USER", "LOGNAME", "PATH", "LANG", "LC_ALL", "TERM", "TZ",
        "XDG_CONFIG_HOME", "XDG_DATA_HOME", "XDG_RUNTIME_DIR", "DBUS_SESSION_BUS_ADDRESS"
    }}


def files(root):
    for directory in ("src", "tests", "e2e"):
        for path in (root / directory).rglob("*"):
            name = path.relative_to(root).as_posix()
            if path.is_file() and source(name):
                if path.resolve() != path or path.stat().st_size > 1_000_000:
                    raise ValueError(f"Unsafe source path: {name}")
                yield name, path.read_bytes()


def hook_config(role, work):
    command = shlex.join(["python3", "-I", str(work / ".agents/agy_scope.py"), role])
    def entry(matcher):
        return [{"matcher": matcher, "hooks": [{"type": "command", "command": command, "timeout": 5}]}]
    return {"nx-scope": {"PreToolUse": entry(".*"), "PostToolUse": entry("^read_file$")}}


def check_definition(path, role):
    # Admit only the small schema used here. Extra YAML keys could add tools or agents.
    header = path.read_text().split("---", 2)
    if len(header) != 3 or header[0] != "":
        raise ValueError("Invalid custom agent")
    lines = header[1].strip().splitlines()
    allowed = [f"name: nutrixcel-{role}", "mainAgent: true", "subagent: false",
               "model: inherit", 'commandExecutionPolicy: "off"', "excludeDefaultComponents: true",
               "tools:", "  - read_file", "  - edit_file", "  - write_file"]
    if len(lines) != len(allowed) + 1 or not lines[1].startswith("description: ") or lines[:1]+lines[2:] != allowed:
        raise ValueError("Unexpected Gemini agent capabilities")


def prepare(root, work, role):
    base = dict(files(root))
    for name in (*SKILLS[role], "docs/plans/de-slop.md", "docs/plans/nutrixcel-2.1.md", "package.json", "tsconfig.json",
                 f".agents/agents/nutrixcel-{role}.md"):
        path = (root / name).resolve()
        if not path.is_relative_to(root):
            raise ValueError(f"External file: {name}")
        write(work / name, path.read_bytes())
    for name in INVENTORIES:
        path = root / "artifacts/manager/locale" / (Path(name).stem.removeprefix("locale-") + ".json")
        if not path.exists():
            path = root / name
        if path.exists():
            write(work / name, path.read_bytes())
    check_definition(work / f".agents/agents/nutrixcel-{role}.md", role)
    for name, data in base.items():
        write(work / name, data)
    shutil.copyfile(ROOT / "scripts/agy_scope.py", work / ".agents/agy_scope.py")
    record(work / ".agents/hooks.json", hook_config(role, work))
    return base


@contextmanager
def checkout(root, role):
    # HEAD lacks the user's uncommitted app. Start empty and copy only approved inputs.
    git = ["git", "-C", str(root), "worktree"]
    with tempfile.TemporaryDirectory(prefix=f".nx-{role}-", dir=root.parent) as directory:
        work = Path(directory) / "work"
        sp.run([*git, "add", "--quiet", "--no-checkout", "--detach", work, "HEAD"], check=True)
        try:
            yield work, prepare(root, work, role)
        finally:
            sp.run([*git, "remove", "--force", work], check=True)


def inspect_cli(work, args):
    answer = sp.run([*CLI, "--output-format", "json", *args], cwd=work,
                    env=env(), stdin=sp.DEVNULL, capture_output=True, timeout=45, check=True)
    data = json.loads(answer.stdout)
    if data["status"] != "SUCCESS" or data["num_turns"] or data["usage"]["total_tokens"]:
        raise ValueError("Unexpected CLI inspection result")
    return data


def preflight(work, role):
    config = inspect_cli(work, ["-p", "/config"])["response"].splitlines()
    if "useG1Credits\tfalse" not in config or "modelProvider\t" not in config:
        raise ValueError("Cannot confirm plan-only billing")
    agents = inspect_cli(work, ["-p", "/agents"])["command"]["data"]["agents"]
    if agents.count(f"nutrixcel-{role}") != 1:
        raise ValueError("Missing project agent")
    hooks = inspect_cli(work, ["-p", "/hooks"])["response"].splitlines()
    for event, groups in hook_config(role, work)["nx-scope"].items():
        matcher = groups[0]["matcher"]
        command = groups[0]["hooks"][0]["command"]
        if f"nx-scope\tenabled\t{event}\t{matcher}\tcommand\t{command}" not in hooks:
            raise ValueError(f"Missing scope policy: {event}")
    models = inspect_cli(work, ["models"])["command"]["data"]["models"]
    if MODELS[role] not in {m["id"] for m in models}:
        raise ValueError(f"Model unavailable: {MODELS[role]}")


def brief(root, work, role, feedback):
    return f"""Read {work / WORKER} before anything else.
Use read_file on every one of these guides in order before editing. Read the whole short files.
{chr(10).join(SKILLS[role][1:])}
Your worktree root is {work}. Use absolute paths with read_file, edit_file and write_file.
Your brief overrides any suggestion to start helpers, PRs, publish, use shell, or ask questions.
No agents, no delegation, no shell, no web, no personal files. Verification commands run separately
by the manager. You can read any .ts, .tsx and .css under src, tests, e2e, package.json and
docs/plans/de-slop.md, docs/plans/nutrixcel-2.1.md, and generated docs/plans/locale-recipe.json / locale-medical.json / locale-scanner.json inventories when needed. Only edit the following paths (trailing / allows children):
{chr(10).join(SCOPE[role])}
Do not modify existing tests to make failures pass. Preserve current data, behavior, selectors and
other people's work. Implement in the checkout with actual edits, not a proposed plan. In the final
answer give changed files, one concrete risk and a way to prove it per the skills, remaining gaps.
{(root / '.agents/briefs' / (role + '.md')).read_text() if not feedback else 'Repair only this verified issue. Keep unrelated work intact.'}
{feedback}"""


def collect(root, work, base, role, folder, accept):
    """Record a reviewable patch even if the agent timed out. Import only complete approved edits."""
    current = dict(files(work))
    names = sorted(name for name in base.keys() | current.keys() if base.get(name) != current.get(name))
    delta = []
    for name in names:
        if not owned(name, role) or name not in current or not current[name].strip():
            raise ValueError(f"Rejected out-of-scope edit or deletion: {name}")
        delta.extend(difflib.unified_diff(base.get(name, b"").decode().splitlines(True),
                                         current[name].decode().splitlines(True),
                                         f"a/{name}" if name in base else "/dev/null", f"b/{name}"))
    write(folder / "changes.patch", "".join(delta).encode())
    if not accept:
        return []
    if set(SKILLS[role]) - read_log(work):
        raise ValueError("Missing skill evidence")
    for name in names:
        path = root / name
        if path.resolve() != path or (path.read_bytes() if path.exists() else None) != base.get(name):
            raise ValueError(f"Concurrent change in {name}, patch kept for review")
    for name in names:
        mode = (root / name).stat().st_mode & 0o777 if name in base else 0o644
        write(root / name, current[name])
        (root / name).chmod(mode)
    return names


def terminate(proc):
    if proc.poll() is None:
        os.killpg(proc.pid, signal.SIGTERM)
        try:
            proc.wait(5)
        except sp.TimeoutExpired:
            os.killpg(proc.pid, signal.SIGKILL)
            proc.wait()


def execute(work, role, prompt, folder, cancelled, *, cli=None, idle_timeout=2400):
    """Run one turn. Keep aggregate usage and tool counts, never raw event streams."""
    import time
    import threading
    import queue
    if cancelled():
        raise InterruptedError("Stopped before launch")
    command = [*(cli or CLI), "--model", MODELS[role], "--agent", "nutrixcel-" + role,
               "--mode", "accept-edits", "--disable-slash-commands",
               "--print-timeout", "0", "--output-format", "stream-json", "-p", prompt]
    proc = sp.Popen(command, cwd=work, stdin=sp.DEVNULL, stdout=sp.PIPE, env=env(),
                    stderr=sp.DEVNULL, start_new_session=True)
    events = queue.Queue()
    def stream():
        for line in proc.stdout:
            events.put(line)
        events.put(None)
    pump = threading.Thread(target=stream, daemon=True)
    pump.start()
    deadline = time.monotonic() + idle_timeout
    info = {"pid": proc.pid, "tools": {}, "status": "running"}
    seen = set()
    ready = False
    result = None
    try:
        record(folder / "progress.json", info)
        while True:
            if cancelled() or time.monotonic() >= deadline:
                raise TimeoutError("Stopped or timed out")
            try:
                line = events.get(timeout=0.5)
            except queue.Empty:
                continue
            if line is None:
                break
            deadline = time.monotonic() + idle_timeout
            event = json.loads(line)
            if event["event"] == "init":
                init = event["init"]
                if init.get("agent") != "nutrixcel-" + role or init.get("model") != MODELS[role]:
                    raise ValueError("Unexpected agent or model")
                info.update(model=init["model"], agent=init["agent"])
                ready = True
            if event["event"] == "step_update":
                step = event["step_update"]
                tool = step.get("tool_name") or step.get("tool_info", {}).get("name")
                if step.get("subagent_info") or tool in {"invoke_subagent", "define_subagent", "run_command"}:
                    raise ValueError("Unexpected delegation or shell attempt")
                if tool and step.get("state") == "DONE":
                    info["tools"][tool] = info["tools"].get(tool, 0) + 1
                    details = step.get("tool_info", {})
                    parameters = details.get("parameters") or {}
                    if tool == "read_file" and not details.get("error") and details.get("output") and not info.get("writing"):
                        path = target_path(work, parameters) if "Path" in parameters else work
                        if path.is_relative_to(work):
                            name = path.relative_to(work).as_posix()
                            if name in SKILLS[role]:
                                seen.add(name)
                            info["latest_read"] = name
                    if tool in {"edit_file", "write_file"}:
                        info["writing"] = True
                    info["confirmed_reads"] = sorted(seen)
                    info["skills"] = sorted(read_log(work))
                    if step.get("tool_info", {}).get("error"):
                        info["last_error"] = str(step["tool_info"]["error"])[:320]
                    record(folder / "progress.json", info)
            if event["event"] == "result":
                result = event["result"]
        code = proc.wait(timeout=10)
        if result is None:
            raise ValueError(f"CLI exited without a result ({code})")
        info.update(usage=result.get("usage", {}), turns=result.get("num_turns"), exit=code)
        error = str(result.get("error") or "")
        write(folder / "response.txt", (result.get("response") or error).encode())
        if any(token in error.lower() for token in ("quota", "rate limit", "resource_exhausted", "429")):
            raise RuntimeError("Quota exhausted")
        if code or not ready or result.get("status") != "SUCCESS":
            raise RuntimeError("Agent did not finish. Inspect the local response.")
        if info.get("writing") and (set(SKILLS[role]) - seen or set(SKILLS[role]) - read_log(work)):
            raise ValueError("Required read_file events not confirmed by both CLI and scope hook")
        info["status"] = "success"
    finally:
        terminate(proc)
        pump.join(timeout=2)
        proc.stdout.close()
        info["skills"] = sorted(read_log(work))
        if info["status"] == "running":
            info["status"] = "interrupted"
        record(folder / "progress.json", info)
    return info
