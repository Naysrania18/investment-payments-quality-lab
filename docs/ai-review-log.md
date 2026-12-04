# AI review log

Use this log to record every time AI-generated code or tests were used in this repo and what a human review found. Keep entries honest and specific.

> This file is an **empty template**. Add one row per AI-assisted change.

| Date | Prompt used | What the AI generated | Issues I found | Fix |
|---|---|---|---|---|
| | | | | |

## How to fill in each column
- **Date:** YYYY-MM-DD.
- **Prompt used:** the actual prompt (or a link to it), not a summary.
- **What the AI generated:** file(s) and a one-line description.
- **Issues I found:** what was wrong or risky when reviewing (wrong assertion, hard wait, hardcoded secret, flaky locator, missing cleanup, invented API, ...). Write "none found" only if you really reviewed it.
- **Fix:** what you changed, or the commit.

## Review checklist
- [ ] Does it follow `.github/copilot-instructions.md`?
- [ ] Does each assertion check something that could actually fail?
- [ ] Is test data isolated and cleaned up?
- [ ] Any secrets, real data or invented endpoints?
- [ ] Did I run it, and did I see it fail first when the behaviour is broken?
