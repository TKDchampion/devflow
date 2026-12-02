# Claude Code tool strategy

Use built-in capabilities when available, and keep these fallbacks so the workflow still works across plans and versions.

| Gate | Preferred capability | Fallback |
|---|---|---|
| Repository exploration | Built-in Explore agent, invoked with `model: "sonnet"` on the Agent call so it never inherits the Opus session model | Read, Grep, and Glob in the current context |
| Runtime verification | Bundled `/verify` or `/run` when the user invokes it | `devflow:verify` with direct local tools |
| Correctness review | devflow:code-reviewer agent with the review playbook, plus devflow:finding-verifier for P0/P1 findings | Bundled `/code-review` (`/review`) when it can review the exact staged target; the playbook and confidence scores are then not applied |
| Security review | Bundled `/security-review` when its git-remote assumptions fit | devflow:security-reviewer agent |
| Performance review | Focused independent reviewer | devflow:performance-reviewer agent |
| Cleanup | Bundled `/simplify` after correctness is settled | `devflow:improve` |

Do not shadow bundled skill names. The plugin namespace keeps the custom gates separate. Do not claim a bundled capability ran unless its result is present in the conversation.
