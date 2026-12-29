# Model routing

Decisions and reviews run on Opus; implementation runs on Sonnet by default and escalates when a plan is harder than its tag. Models and effort are pinned in frontmatter, so never switch them by hand. The only run-time decision is which implementing skill runs each plan. The reasons behind the pins and how to tune cost against quality are for maintainers, under 「模型配置」 in `CUSTOMIZATION_GUIDE.md`.

## Models per stage

| Stage | Skills and agents | Model | Effort |
|---|---|---|---|
| Decisions | `grill`, `tradeoff`, `plan` | `opus` | `xhigh` |
| Analysis (forks) | `analyze`, `architecture` | `opus` | `high` |
| Hard implementation and corrections | `implement`, `improve` | `opus` | Not pinned |
| Default implementation (fork) | `implement-lite` | `sonnet` | Not pinned |
| Adjusting listed existing tests (fork) | `write-tests` | `sonnet` | Not pinned |
| Checks and runtime verification (forks) | `validate`, `verify` | `sonnet` | Not pinned |
| Branch and commit (forks) | `branch`, `commit` | `haiku` | Not pinned |
| Independent review | All reviewer agents and `finding-verifier` | `opus` | Not pinned |
| Everything else | `develop`, `checkpoint`, `finish`, `review-routing`, `overrides`, and the review skills | Not pinned | Not pinned |

A fork's model always applies. In the main conversation a skill's `model` applies only when the user types it as `/name`; when `devflow:develop` invokes it, the session model stays. That is why `develop` has a model guard and the session must run on Opus or stronger. A pinned model that `availableModels` or auto mode does not allow is skipped without an error.

## Tagging a plan

`devflow:plan` gives every plan an `實作模型` tag with a one-line reason:

- `sonnet`: every plan by default, large or small, as long as it lists the exact files, interfaces, and acceptance criteria.
- `opus`: only a plan that itself implements concurrency or shared mutable state, a data migration, or security-sensitive logic (authentication, authorization, secrets, cryptography, untrusted input handling).

Judge the plan's own work, not the task's risk level. A plan too vague for Sonnet is tightened, not tagged `opus`. A decision that cannot be settled while planning belongs in `devflow:tradeoff`. The user may change any tag when approving.

## Routing a plan

- `實作模型：opus`, or a missing or unclear tag → `devflow:implement`
- `實作模型：sonnet` → `devflow:implement-lite`
- `devflow-implement` exists without `devflow-implement-lite` → `devflow:implement` for every plan ("The implement-lite fallback" in `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`)

## Escalate, never downgrade

A plan moves from `sonnet` to `opus` when `devflow:implement-lite` reports `需升級`, or when the plan receives 🔴 紅燈 and needs re-implementation. The existing edits stay and the scope is unchanged, so no new approval is needed. Only the user moves a plan from `opus` to `sonnet`. Say in the progress update whenever a plan runs on a different skill than its tag selects, and why.
