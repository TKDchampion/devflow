---
name: review-routing
description: Decide which specialist reviews (security, performance, test, or additional reviewer agents) must run for one devflow plan's staged diff. Use when devflow:checkpoint selects reviews; replace it with a devflow-review-routing skill to change the routing.
argument-hint: <risk analysis, staged file list, diff summary, and test-integrity result>
allowed-tools: Read, Grep, Glob
---

# Review routing

## External override

If `devflow-review-routing` (or `<plugin>:devflow-review-routing`) is available, invoke it with the same arguments and follow it instead of this file, unless it sent you here. Rules: `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

**Goal**: pick only the specialist reviews that the change in `$ARGUMENTS` needs. Run no review and change no file. If the staged file list is missing, inspect `git diff --cached --name-only`.

| Specialist | Run when the staged diff touches |
|---|---|
| `devflow:security-review` | Authentication, authorization, secrets, sensitive data, untrusted input, payments, tenancy, network boundaries, or dependencies |
| `devflow:performance-review` | Hot paths, high-volume queries, caches, fan-out, concurrency, resource usage, latency, or scalability |
| `devflow:test-review` | Any test file, or anything `test-integrity.mjs` reported. A diff without test changes never needs it: devflow adds no new unit tests |

`devflow:review` always runs and is not decided here.

Return `Review 路由` with one line per specialist: `執行` or `不執行`, and the reason tied to the risk analysis or the staged files. List any additional reviewer agent to run, with its reason.
