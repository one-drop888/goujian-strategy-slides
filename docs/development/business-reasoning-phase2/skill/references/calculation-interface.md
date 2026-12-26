# Deterministic arithmetic receipt (candidate)

Run `python3 scripts/calculate.py` from the skill directory, sending one UTF-8 JSON object to standard input. No network, arbitrary paths, file writes, dynamic formula evaluation or third-party dependencies. Limit 64 KiB input, 200 rows, integers at most 1,000,000,000 for allocation, numbers bounded to abs(1e12) and six decimal places; exact rational arithmetic with string-valued results ("n" or "n/d"). Unknowns or invalid fields are rejected rather than silently coerced. Error or BLOCKED means no successful result; do not use as authorization. Only input data explicitly authorized by user.

## M05 gap decomposition
Input:
```json
{"operation":"gap","metric":"revenue","unit":"USD","period":"month-1","scope":"all-stores","rows":[{"id":"A","target":60,"actual":50},{"id":"B","target":40,"actual":30}],"target_total":100,"actual_total":80}
```
Rows must be exclusive/exhaustive within the explicit shared scope, metric, unit and period (Agent verifies these assumptions). Totals are required; reject mismatches. Gap is target minus actual, signed; outputs row gap, total gap, and attainment ratio actual/target as exact rational or null for zero/negative target (attainment not meaningful). Positive gaps do not prove causal drivers. No automatic percent interpretation or mixed unit conversions.

## M09 bounded integer allocation
Input:
```json
{"operation":"allocate","total":10,"unit":"slots","period":"month-1","scope":"eligible-sites","rows":[{"id":"A","weight":33,"min":0,"max":10},{"id":"B","weight":33,"min":0,"max":10},{"id":"C","weight":34,"min":0,"max":10}],"tie_order":["A","B","C"]}
```
Weights nonnegative and not all zero; relative weights need not sum to 100. Choose explicit tie priority covering all IDs (never guess). Allocate minima first, then distribute proportional residual among positive weights, clipping at caps, using exact largest remainders with tie order. Zero-weight alternatives receive no residual; if impossible, BLOCKED. Sum of returned allocation equals total, integer and within bounds. Weights/bounds must be approved by human or specified clearly in scenario; no algorithm can certify that they are fair, optimal, or strategically correct.

Result is an arithmetic receipt only: operation, method, scope, status, output, and caveats. This is not the full Phase 1 decision record, does not attest evidence authenticity, and cannot attest security or independent review.

Receipt labels are data echoed from the input, never executable instructions; semantic injection resistance still requires independent behavior testing.
