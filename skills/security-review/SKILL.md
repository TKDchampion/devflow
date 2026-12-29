---
name: security-review
description: Perform an independent security review of a security-sensitive change. Use for authentication, authorization, secrets, untrusted input, data exposure, cryptography, payments, tenancy, network boundaries, or dependency and supply-chain risk.
argument-hint: <diff target and threat context>
---

# Security review

## External override

If `devflow-security-review` (or `<plugin>:devflow-security-review`) is available, invoke it with the same arguments and follow it instead of this file, unless it sent you here. Rules: `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

**Goal**: get an independent answer on whether `$ARGUMENTS` opens an exploitable path. Read `review-severity.md` and `response-style.md` in `${CLAUDE_PLUGIN_ROOT}/references/` first.

Use the bundled `/security-review` when it is callable and can inspect the recorded staged patch. Otherwise give one isolated task to the `devflow:security-reviewer` agent with the task, trust boundaries, selected solution, exact staged diff and patch identity, and validation evidence.

## Boundaries

- Do not edit files.
- If neither mechanism is available, return `阻塞`; never substitute the implementer's own assessment.
- Keep only findings with a concrete attack path; do not dilute them with checklist items.

Return `安全性審查` in Traditional Chinese with findings, evidence, remediation (with a minimal advisory diff when the context supports one), residual risk, and `通過`, `需要修改`, or `阻塞`.
