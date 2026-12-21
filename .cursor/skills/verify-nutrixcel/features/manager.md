# Antigravity manager

In the application worktree, run these checks before any real job.

    python3 scripts/check_agent_models.py
    python3 scripts/check_pstack.py
    python3 scripts/test_antigravity.py
    python3 scripts/antigravity.py dry-run
    python3 scripts/antigravity.py status

The dry run must not start any process. Verify that a fourth simultaneous session waits,
that finished slots can be reused without any cumulative call limit, and that
an interrupted job can resume across dates. Check missing guides, quota errors
and stale files with the fake CLI tests. Never spend a real turn for these cases.

For an authorized run follow [the runbook](../../../../docs/antigravity.md).
Inspect the per-turn skills, model, changes and test commands in the local report.
Opening a guide only proves access. Confirm that the implemented behavior matches
the feature recipe with the real demo-mode browser journey. If a required case
is missing, send that specific failure back to the owning Gemini role.

To stop a run, use the manager's stop command. Check that its temporary worktree
and child process disappeared, and keep the evidence. Leave other sessions alone.
