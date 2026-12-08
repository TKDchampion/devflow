# Model routing

devflow spends the deepest reasoning on decisions, a strong model on review and hard implementation, and a cheaper model on implementation by default. Decisions run on Opus instead of on Fable, which costs about twice as much per token: `grill`, `tradeoff`, and `plan` at `xhigh`, and the code-reading forks `analyze` and `architecture` at `high`. Models and effort are pinned in skill and agent frontmatter, so nobody switches them by hand. The one decision made at run time is which implementing skill runs each plan.

## Models per stage

| Stage | Skills and agents | Model | Effort |
|---|---|---|---|
| Decisions | `grill`, `tradeoff`, `plan` | `opus` | `xhigh` |
| Analysis forks | `analyze`, `architecture` | `opus` | `high` |
| Hard implementation and corrections | `implement`, `improve` | `opus` | Not pinned |
| Default implementation | `implement-lite` | `sonnet` | Not pinned |
| Tests before implementation | `write-tests` (fork, only for `測試策略：先寫測試`) | `sonnet` | Not pinned |
| Checks and runtime verification | `validate`, `verify` | `sonnet` | Not pinned |
| Branch and commit | `branch`, `commit` (forks) | `haiku` | Not pinned |
| Independent review | `code-reviewer`, `finding-verifier`, `security-reviewer`, `performance-reviewer`, and `test-reviewer` agents | `opus` | Not pinned |
| Everything else | `develop`, `checkpoint`, `finish`, `review-routing`, `overrides`, and the review skills | Not pinned | Not pinned |

How a model pin takes effect depends on where the skill runs:

- **Main conversation (every skill except the forks below)**: a skill's `model` applies only when you type it as `/name`, and lasts until the turn ends. When `devflow:develop` or Claude invokes the skill, the session model is kept. `develop` invokes every stage, so start the session on Opus; then the decision stages, `implement`, `improve`, fixes after a failed check, and `checkpoint` all run on Opus. `develop`'s model guard enforces this: at the start of every workflow turn it reads the model that actually replied from the session transcript (`scripts/session-model.mjs`) and stops unless it is Opus, Fable, or Mythos.
- **Forked subagents (`analyze`, `architecture`, `write-tests`, `implement-lite`, `validate`, `verify`, `branch`, `commit`)**: `context: fork` runs each in its own subagent, so its `model` applies however it is invoked: Opus at `high` for `analyze` and `architecture`, Sonnet for `write-tests`, `implement-lite`, `validate`, and `verify`, and Haiku for `branch` and `commit`. `analyze` and `architecture` read a lot of code; in a fork that reading never enters the main conversation, which would otherwise resend it on every later step. `branch` and `commit` are mechanical, and their override skills' text stays out of the main conversation too. A fork cannot see the conversation or ask the user, so the caller passes everything it needs, and only its result contract comes back (see `${CLAUDE_PLUGIN_ROOT}/references/gate-contracts.md`). `validate` and `verify` never edit code: they report, and the caller fixes failures in the main conversation and invokes them again. Their command output and browser steps stay in the fork, so the main conversation does not resend them on every later step. Checkpoint then runs in the main conversation on the session model. `write-tests` runs in its own fork so the agent that writes the tests never shares a context with the one that implements; its expected values come from the acceptance criteria the user approved on Opus, so Sonnet only has to encode them. The test lock and `test-integrity.mjs` are scripts and cost no tokens; `test-review` runs only when a plan wrote or touched tests or the integrity check flagged something (see `${CLAUDE_PLUGIN_ROOT}/references/testing-integrity.md`).
- **Reviewer agents**: they run in their own context on their own model, so they never change the main conversation's model.

The remaining main-conversation skills stay unpinned on purpose. A `model` there has no effect when `develop` invokes them, and a weaker pin would take effect when the user types a gate such as `/devflow:checkpoint` directly, outside `develop`'s model guard. Do not pin their `effort` either: it lasts until the turn ends, and `develop` often runs implementation, checks, and checkpoint in one turn, so a low effort on one stage would carry into the reviews and the commit gate.

A skill's `effort` applies however the skill is invoked, until the turn ends. Decision stages end their turn at a user gate (a question, a choice, or plan-set approval), so `xhigh` does not carry into implementation. `analyze` and `architecture` run at `high` rather than `xhigh` because they are forks that mostly read code: at `xhigh` they traced far more files than the result needed (one `architecture` fork used 116 calls and about half of a whole workflow's cost), while the choices they feed, `tradeoff` and `plan`, keep `xhigh`. Without a pinned effort, work in the main conversation runs at the session level: the one picked with `/effort` or the `/model` picker, or the model's default, which is `medium` for Opus 5.5. A subagent on a different model from the session's, such as the `implement-lite` fork, runs at its own model's default instead. `CLAUDE_CODE_EFFORT_LEVEL` overrides every pinned effort.

A pinned model is skipped without an error, and the active model is kept, when the organization's `availableModels` allowlist excludes it or when auto mode does not support it. If decisions seem to run on the wrong model, check this first.

## Tagging a plan

`devflow:plan` gives every plan an `實作模型` tag of `sonnet` or `opus` with a one-line reason. Sonnet is the default: precision comes from planning on the stronger model, reviewing on Opus, and escalating when needed, not from implementing on Opus.

- `sonnet`: every plan by default, large or small, including plans that cross module boundaries or change a public contract, as long as the plan lists the exact files, interfaces, and acceptance criteria.
- `opus`: only a plan that itself implements concurrency or shared mutable state, a data migration, or security-sensitive logic (authentication, authorization, secrets, cryptography, untrusted input handling). `devflow:implement-lite` would stop and escalate these anyway, so tagging them `opus` saves a wasted fork.

Judge the plan's own work, not the task's overall risk level: a HIGH task can contain plans that only add tests or wire an existing interface. When a plan is not specific enough for Sonnet, tighten the plan until it leaves no design decision to the implementer; do not tag it `opus` instead. If a decision cannot be settled at planning time, it belongs in `devflow:tradeoff`, not in the implementation.

The tags are part of the plan set the user approves, and the user may change any tag when approving.

## Routing a plan

`devflow:develop` picks the implementing skill from the approved tag:

- `實作模型：opus` → `devflow:implement`
- `實作模型：sonnet` → `devflow:implement-lite`
- A missing or unclear tag, for example from an overriding plan skill that does not emit one → `devflow:implement`

External overrides take priority over the tag. When `devflow-implement` exists without `devflow-implement-lite`, every plan goes to `devflow:implement`. The rule is "The implement-lite fallback" in `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

## Escalate, never downgrade

A plan moves from `sonnet` to `opus` in two cases, and never from `opus` to `sonnet` without the user changing the tag:

- `devflow:implement-lite` reports `狀態：需升級` because the plan is harder than its tag. `devflow:develop` continues the same plan with `devflow:implement`, keeping the edits the fork already made. This changes the model, not the scope, so it needs no new plan-set approval.
- The plan receives 🔴 紅燈. `devflow:improve` runs on `opus`, and any re-implementation in that correction cycle uses `devflow:implement`.

Say in the progress update whenever a plan runs on a different skill than its tag selects, and why.

## Tuning

- Lower decision cost: change `grill`, `tradeoff`, and `plan` from `xhigh` to `high`, or remove the `effort` line so they run at the session level.
- Deeper analysis: change `analyze` or `architecture` back to `xhigh` when its result keeps missing impact it should have found.
- Highest decision quality: switch the session to Fable with `/model` before deciding, and back to Opus after approving the plan set. Fable costs about twice as much per token. Changing the decision stages to `model: fable` only helps when you type them yourself, because `develop` keeps the session model.
- Higher quality for one plan: change its tag to `opus` when approving. `implement` and `improve` run in the main conversation, so changing their `model` has no effect when `develop` invokes them.
- Higher quality across the board: change `implement-lite` to `opus`, or tag every plan `opus` when approving.
- Stronger checks or verification: change `validate` or `verify` to `model: opus`. Keep `context: fork`; removing it moves the work back into the main conversation, where the frontmatter `model` no longer applies and its output fills the main context again.
- Keep the main conversation small. It runs on Opus and rereads its whole context on every step, so its size, not the forks or reviewers, drives most of the cost. After the plan set is approved and after each plan commit, `develop` suggests clearing the conversation and resuming from the state file (`${CLAUDE_PLUGIN_ROOT}/references/workflow-state.md`). A pause longer than about an hour also rewrites the whole cached context, so clearing before a long pause saves the most.
- Each model keeps its own prompt cache. Every fork starts with an empty context and reads the files it needs again, which is part of the price of the cheaper model. The larger the plan, or the longer the check output and browser session, the more the fork saves, because the main conversation resends its whole long context on every step.
