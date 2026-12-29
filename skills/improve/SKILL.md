---
name: improve
description: Apply confirmed review findings, simplify the resulting code when useful, and route the change back through affected checks. Use only after review identifies actionable issues or the user explicitly requests cleanup.
argument-hint: <accepted findings and current change>
model: opus
---

# Improve

## External override

If `devflow-improve` (or `<plugin>:devflow-improve`) is available, invoke it with the same arguments and follow it instead of this file, unless it sent you here. Rules: `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

**Goal**: resolve the findings in `$ARGUMENTS` with the smallest correct change, inside the selected solution and the active plan's scope. Read `review-severity.md` and `response-style.md` in `${CLAUDE_PLUGIN_ROOT}/references/` first.

## What to fix

Verify each finding against the code before editing.

| Finding | Do |
|---|---|
| Confirmed P0/P1 | Fix |
| Confirmed P2 | Fix when safely in scope; otherwise disclose |
| P3 | Only when requested, or obviously safe and local |
| `需確認` (信心 50–79) | Only when the user confirms it or asks |
| False positive | Reject with concise evidence; do not change correct code |

## Boundaries

- A fix that needs a different architecture, dependency, public contract, or migration strategy goes back to `devflow:tradeoff`.
- Never edit tests here, and never add new ones. When an existing test must be restored or adjusted, have `devflow:develop` run the cycle under its "Test lock".
- Use the bundled `/simplify` only after correctness findings are settled, and only on the current change.
- Any edit voids the previous signal. Rerun `devflow:validate`, and `devflow:verify` for affected scenarios, with the arguments their contracts in `gate-contracts.md` list, including the previous results and what changed. Then return to `devflow:checkpoint` for a fresh review.

Return `改善結果` with fixed, rejected, deferred, and re-check-required items. Do not hide residual findings.
