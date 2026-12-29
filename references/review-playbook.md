# Review playbook

How the independent correctness reviewer finds problems in one plan's staged diff. `references/review-severity.md` decides what a finding is worth; this file decides how to look for it. Language- and framework-specific checks belong in a `devflow-review` override or a project-specific reviewer, not here.

## Principles

- Make every check concrete enough to act on. "Look at the interface design" finds nothing; "follow each optional parameter's default into the callee" does.
- Leave mechanical checks to tools. Do not report what the formatter, linter, type checker, or the plan's validation commands already catch.
- Recall first, precision second. While searching, do not drop a finding because you are unsure; give it an honest `信心` score and let the confidence rules and the verifier filter it.
- Every finding needs a trigger. If you cannot say what input, call, or action makes it go wrong and who would hit it, it is not a finding.

## Scope

- Review the lines the staged diff adds or changes, plus the callers and callees they directly affect.
- Report a pre-existing issue only when this diff makes it easier to trigger, and name the change that does.
- Do not report preferences that have no consequence.

## Reading order

1. Restate in one sentence what the plan should make true, from its task and acceptance criteria.
2. Read `git diff --cached --stat` and identify the core files: new or changed public interfaces, shared modules, data access, and state management.
3. Read each core file in full, not only its hunks.
4. For every added or changed function, component, method, or endpoint: use Grep to find all of its callers, and open what it calls at least one level down. Keep following whenever you meet a default value, a guard, or a conversion.
5. Walk through every tracing method below. Record one line per method in `追查紀錄`, including `不適用` or `無問題` with the reason, so that no method is skipped silently.
6. Only after forming your own findings, read the supplied validation, verification, and specialist-review evidence. Use it to check the acceptance criteria and the evidence gate, not to dismiss a finding because the checks passed.

If the staged diff changes more than about 400 lines, excluding generated files, snapshots, and lock files, say so in `殘餘風險` as a review-depth limitation, and suggest splitting the plan next time. Still review the whole diff.

## Tracing methods

Each method reads: what you see → what you do → what you ask.

### A. Interfaces and calling conventions

1. **Follow defaults**: optional parameters or fields, and defaults such as `= ''`, `= []`, `= None`, `?? ''`, or `|| 0` → carry that default into the callee until it is used → when the caller omits it, does the code fail loudly, quietly do nothing, or do the wrong thing? If omitting it makes the call meaningless, it should probably be required.
2. **The next caller**: assume someone uses this API knowing only its signature → list the misuses the type system will not stop: a required-in-practice argument left out, two arguments that must be passed together, conflicting flags, a required call order, a value that is type-correct but invalid (empty string, 0, negative). Does misuse produce a visible signal?
3. **Every caller**: a behavior changed (return value, default, exception, side effect, ordering) → find every call site with Grep and check each one → does any caller rely on the old behavior? Shared modules need the most care.
4. **Name matches behavior**: does the name say what the code does? Does an `is`/`has` function return a boolean? Does a getter have side effects?

### B. Failure and boundaries

5. **Silent failure**: an early `return` of an empty value, a `catch` or `except` that does not report, chained optional access, or a fallback such as `|| 0`, `|| ''`, or `?? []` → when this branch runs, can the user or the developer tell? Are valid values such as `0`, `''`, or `false` mistaken for "no value"?
6. **Boundary values**: for each new input, try empty, 0, negative, null or undefined, very long, duplicated, first or last page, time-zone and date edges, and insufficient permission → which one breaks?
7. **Error paths**: dependency failure, timeout, malformed response, permission denied → what does the user or caller see? Are the loading, empty, and error states all handled? Is an error swallowed or handled twice?

### C. State and timing

8. **Out-of-order and concurrent work**: can the same request or job run more than once at a time (typing, switching tabs, rapid clicks, retries, parallel workers)? Can a stale result overwrite a newer one? Does anything run after its owner was torn down or cancelled?
9. **Duplicate actions**: submit, save, delete, pay, or send twice in a row → what happens? Is the action idempotent or guarded while in flight?
10. **Single source of truth**: a value that can be derived from other state is stored again and kept in sync by hand → can the two copies drift apart?

### D. Data contracts

11. **Fields and formats**: added or changed request, response, schema, or config fields → do names, types, nullability, enum values, date formats, and time zones match the other side? Can old data or old clients still be read?
12. **Deletions and renames**: a removed or renamed function, field, route, translation key, config key, or feature flag → Grep the old name. Is anything still using it?

### E. Tests

13. **What the existing tests prove**: search for existing tests of the changed behavior → does the diff make any of them wrong, or loosen one that should have failed? devflow adds no new unit tests, so do not report a missing test as a finding; list behavior nothing covers in `殘餘風險`, and check that the runtime evidence covers it instead.

### F. Consistency

14. **Reinventing**: does the repository already have a helper, component, or utility for this (Grep its keywords)? How does the same module do this elsewhere, and why is this change different?

Security and performance get only a quick look here: untrusted input reaching markup, URLs, queries, or commands; secrets or personal data in URLs or logs; permission checks enforced only on the client; unbounded loops, per-item remote calls, or unbounded data. Report what you find; the deep pass belongs to `devflow:security-review` and `devflow:performance-review`.

## Latent issues

A latent issue does not occur with today's callers or data, but the next caller or the next requirement change will hit it easily, and nothing will signal it when they do. It is a real P2 finding, not speculation, when you can state a concrete trigger and the consequence is silent failure or wrong data. Write `今天會發生嗎：不會` and say who would hit it.

Speculation is a claim with no concrete trigger, or one that depends on code or behavior that does not exist. Do not report it.

## Finding format

Every finding uses these labels in this order. Drop any finding that cannot fill `觸發` and `影響`.

- `位置`: `path:line`, plus related locations
- `觸發`: the input, call, or action that makes it go wrong
- `問題`: what the code does wrong
- `影響`: what the user or developer experiences: an error, silent failure, or wrong data
- `今天會發生嗎`: `會` with the path that reaches it today, or `不會` with why not and who would hit it
- `證據`: the code path you followed, with locations
- `建議`: a concrete fix; offer the stronger alternative when one exists, such as making a parameter required
- `信心`: 0–100, scored by the rules in `references/review-severity.md`
- `需確認`: what could not be confirmed, or `無`

Add `參考修改（尚未套用）` when the fix is concrete and supported by the repository context.

### A good finding

```text
### P2 — 沒傳 permissionId 時搜尋會安靜失效
- 位置：ContactSelect.tsx:18（相關：contact.ts:93-94）
- 觸發：使用 ContactSelect 時沒傳 permissionId（型別是選填，預設空字串）
- 問題：fetchContacts 遇到空的 privilegeId 直接回空陣列
- 影響：下拉永遠沒有選項，也沒有任何錯誤或警告
- 今天會發生嗎：不會，現有使用處都有傳；會踩到的是下一個新用這個元件的人
- 證據：ContactSelect.tsx:18 把 permissionId ?? '' 傳給 fetchContacts；contact.ts:93 在 privilegeId 為空時直接 return []
- 建議：改成必填，讓型別檢查擋下來；不能改必填時，在開發環境遇到空值印出警告
- 信心：85
- 需確認：無
```

It follows the default into the callee, states that it does not happen today and who will hit it, and proposes a fix with a stronger alternative.

### Findings to avoid

- 「`ContactSelect` 的介面設計可以更好。」 There is no trigger and no fix.
- 「建議加上錯誤處理。」 It does not say where, for which error, or what the user sees.
- 「`fetchContacts` 的 `privilegeId` 可能是空字串。」 It describes the code without a consequence.
- 「建議把 `useMemo` 拿掉。」 It is a preference with no consequence: P3 at most, usually not reported.

## Team watch list

When a reviewer, teammate, or later PR catches an issue that this review missed, add one line here: the pattern, the tracing method that would have found it, and a short example. Keep this list free of project-specific secrets.
