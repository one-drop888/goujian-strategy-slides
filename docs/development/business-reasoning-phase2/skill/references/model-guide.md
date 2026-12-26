# Routing and verification guide

Use a primary model based on the decision rather than keyword matching; explain the primary choice briefly. These are Agent reasoning methods, not 12 trained models. M05/M09 have bounded arithmetic support, M12 is a procedural challenge. Other models are guidance only; effectiveness not verified.

| ID | Use | Required approach / stopping rule |
|---|---|---|
| M01 | Ambiguous objective | Define owner, decision, measurable success and constraints; ask if competing aims cannot be prioritized. |
| M02 | Entrenched assumptions | Separate necessary conditions from inherited rules; test counterexamples; never discard law or capacity. |
| M03 | Interdependent processes | Map dependencies, bottlenecks, delays and feedback; mark unsupported relationships as hypotheses. |
| M04 | Attribution | Compare like groups/time windows, confounders, selection and counterfactual; report association only if identification fails. |
| M05 | Actual vs target performance | Reconcile totals and contributions using same metric, scope and period; identify largest gaps; don't call a gap its root cause. |
| M06 | Market and competition | Define market and comparable numerators/denominators; use Five Forces for structure, not automatic market-share forecasts. |
| M07 | Customer value | Use JTBD to investigate choices in context; distinguish sampling, intent, actual behavior and willingness to pay. |
| M08 | Economics | Separate actual cost, budget, incremental contribution and cash; classify one-off and recurring costs, check units and horizon. |
| M09 | Allocation | Ask who sets weights and why; require fixed totals, explicit min/max, integer unit, eligible alternatives and tie order. First test feasibility, then provide an auditable candidate. |
| M10 | Scenarios | State assumptions and ranges, change one variable at a time, check breakpoints and capacity; scenarios are not verified forecasts. |
| M11 | Multi-option decision | Reject hard-constraint failures, compare status quo and alternatives on same scope; don't guess user preferences. |
| M12 | Challenge | Name strongest contrary plausible explanation and evidence that would flip decision. Identify smallest practical independent test; avoid proving by rhetoric. |

### Priority methods
M05: distinguish gap measurement, driver decomposition and cause testing. If totals don't reconcile, do not rank drivers. In conversion comparisons, require equivalent mature cohorts, denominators and time windows.
M09: use preconfirmed weights; assess opportunity, performance and capacity separately. Compare sensitivity and unintended incentives. The allocator uses lower bounds as fixed starting allocation followed by proportional residual distribution; this is a specified rule, not a proof of global optimality or equity. If users intend a different rule, do not silently substitute it.
M12: challenge the leading claim with plausible alternatives, detect mixed definitions, conflicting evidence, excluded groups and feasibility. State alternative test and condition for revising the conclusion. For critical decisions invite a separate authorized reviewer; record NOT_RUN if none.
