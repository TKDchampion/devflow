---
name: performance-review
description: Perform an independent review of a performance-sensitive change. Use for hot paths, high-volume queries, caches, fan-out, concurrency, resource usage, latency, throughput, or scalability risk.
argument-hint: <diff target and workload assumptions>
---

# Performance review

## External override

If `devflow-performance-review` (or `<plugin>:devflow-performance-review`) is available, invoke it with the same arguments and follow it instead of this file, unless it sent you here. Rules: `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

**Goal**: get an independent answer on whether `$ARGUMENTS` regresses under its real workload. Read `review-severity.md` and `response-style.md` in `${CLAUDE_PLUGIN_ROOT}/references/` first.

Give one isolated task to the `devflow:performance-reviewer` agent with the workload and scale assumptions, selected solution, exact staged diff and patch identity, existing measurements, and validation evidence.

## Boundaries

- Do not edit files.
- If the agent is unavailable, return `阻塞`; never substitute the implementer's own assessment.
- Never invent benchmark results; keep reasoned risks apart from measured regressions.

Return `效能審查` in Traditional Chinese with findings, evidence or measurement gaps, remediation (with a minimal advisory diff when the context supports one), residual risk, and `通過`, `需要修改`, or `阻塞`.
