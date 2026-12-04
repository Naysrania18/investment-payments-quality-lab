# Bug report template

**Title:** <Short, specific: what is wrong + where. e.g. "Duplicate transfer created when Idempotency-Key is reused with the same body">

| Field | Value |
|---|---|
| ID | <JIRA key> |
| Reporter / date | |
| Severity | Critical / High / Medium / Low |
| Priority | P1 / P2 / P3 |
| Linked story | <PAY-xxx> |
| Environment | <URL, build/commit, browser or client, OS> |
| Found by | Automated test `<file:line>` / manual / production |
| Regression? | Yes (last good: <build>) / No / Unknown |

### Severity guide (payments)
- **Critical:** money is lost, duplicated or sent to the wrong account; another customer's data is exposed; service down.
- **High:** a core journey is blocked (cannot log in or transfer) with no workaround.
- **Medium:** wrong behaviour with a workaround, or a wrong error message on a money flow.
- **Low:** cosmetic or typo.

## Summary
<One or two sentences.>

## Steps to reproduce
1.
2.
3.

## Expected result
<What should happen, with the rule or story reference.>

## Actual result
<What happens. Include exact error text and HTTP status.>

## Evidence
- Request / response (remove tokens and personal data):
- Screenshot / video / Playwright trace:
- Logs (with correlation / request ID):
- Data used (fake account IDs only):

## Impact
<Who is affected, how many, financial or compliance impact.>

## Suspected cause / notes
<Optional. Facts first, guesses labelled as guesses.>

## Acceptance for the fix
- [ ] Original steps no longer reproduce the issue
- [ ] A regression test exists and is tagged (`@regression`, `@PAY-xxx`)
- [ ] Related scenarios checked (e.g. other endpoints using the same rule)
