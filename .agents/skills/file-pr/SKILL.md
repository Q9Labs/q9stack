---
name: file-pr
description: "Use when opening a pull request or rewriting a PR body."
---

# File PR

Open a ready-for-review PR (not draft) against the default branch unless told otherwise. Check no PR exists for the branch first and read the diff against base.

Write for a reviewer who hasn't seen the code or session: plain English, short sentences, inline file/command names only where helpful, no process narration.

## Structure

Small fixes skip headings: 1-2 sentences on problem and fix, a `Proof:` line, undo line, and footer. Larger changes use these sections in order, omitting empty ones:

```markdown
<1-3 sentences: what went wrong, for whom, with numbers if known. Link issue (`Fixes #47`) here or in Fix.>

## Fix

<What the product does now, one bullet per part + any limits. Use **Before** / **After** images or recordings for visual changes.>

## What changed

**Changed:** <Area>, <area>.
**Untouched:** <Areas a reviewer might worry were hit. Omit for single-area changes.>

## Proof

- <Real product run and observed result.>
- <Checks run on one line: `bun run ci`.>
- Not checked: <genuine gap + what blocked it.>

## Needs you

- <Product call, trade-off, or manual pre/post-merge step. Omit if empty.>

<One sentence on how to undo.>

Created with <model> in <harness>.
```

- **Title:** Conventional type (`feat`, `fix`, `perf`, `refactor`, `docs`, `test`, `chore`, `ci`, `build`, `revert`) + optional scope + plain-English outcome.
- **No em dashes** anywhere in the PR title or body.
- Re-check body after every push so it matches the current diff.
