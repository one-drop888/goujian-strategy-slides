# V2.1 independent exact finding review

**Decision: APPROVED_EXACT_CONTENT — only the 38 enumerated text/code findings.**
Independent Codex reviewer, 2026-12-26T15:36:28.161998+00:00. This re-adjudication does not
change severities, rules, checks, locks, PDF approvals, or the failed original
receipts. It is not a complete release or security gate PASS.

Candidate commit `a625c3d2e179afd09d1c4afb9a459d56004c7d46`. Both downloaded outer evidence ZIPs
were independently hashed:
- [Push run 51943238621, artifact 17909539490](https://github.com/one-drop888/goujian-strategy-slides/actions/runs/51943238621/artifacts/17909539490), SHA256 `ff79ea2a7ef5902bbc5b7792ef490cc139695e61f28391b1228c5722771671c5`.
- [PR run 51943244275, artifact 17910422082](https://github.com/one-drop888/goujian-strategy-slides/actions/runs/51943244275/artifacts/17910422082), SHA256 `b7d4c751220e2eba7bff646a98d0cbfb72d891dee1a5673d171f67b4d4763e4f`.
- Root Skill SHA256 `d50231c76179ae9841ef8c9eae3eb07bc1332642519103e74cfe0ecf9dac884c`; pinned scanner 2.3.1, low-noise fingerprint
  `016a0d9c2bc9f0eabcf31aa1962130df1507c4d1fe98ee3fe3284f40c020f9c5`.

| Run | Profile | Archive SHA256 | Raw JSON SHA256 | Raw SARIF SHA256 | Files | Findings |
|---|---|---|---|---|---:|---|
| push | runtime | `eac5b6f947b8387ba0381765831ae2bc27ee3304e11edd84716810806c3f8fac` | `cb7bc297cf3517f5b5367ff66af63dcf2754cd4ca8093a2531c986d84fab587f` | `e9507f0e38ca59b40696c4c30d844d336c8a13adb069c2e85c092ff41cb68a9e` | 189 | 4 CRITICAL, 27 LOW |
| push | source | `226faccd5ce4e85bfe892dba538b58de15c3f6b29ffbab54f109b28dd864168b` | `d417d9934ac668deba235de02ee879a939637f95fbff6c1e9c661c41100863a5` | `9b902ef2d8744629fa9aeaf87bbafc4e6c2d33b6d5abdbd16c53dcf95c4ea4b5` | 465 | 34 CRITICAL, 4 HIGH, 160 LOW, 8 MEDIUM |
| pr | runtime | `eac5b6f947b8387ba0381765831ae2bc27ee3304e11edd84716810806c3f8fac` | `a1359434878144301158d66bfa81358f5258a6102a45d5e615684de4fc63340a` | `2ab612f26dcd1de1ac0d1abff9863212f3a232a1acf9735b16e395ae5b17721f` | 189 | 4 CRITICAL, 27 LOW |
| pr | source | `226faccd5ce4e85bfe892dba538b58de15c3f6b29ffbab54f109b28dd864168b` | `3da0ef9084841c33ddd06395e1b85fdb63af6bf0924200c9b3ad54dc84df05b0` | `bbbefa216f5a6121372ea85c61f00ffe7c47dfaf5cd958844276322103d5a027` | 465 | 34 CRITICAL, 4 HIGH, 160 LOW, 8 MEDIUM |

Both archives independently safely extracted using the unchanged gate's
archive inspection and tree-digest routines. Snapshot and archive hashes and
lengths, preflight descriptor, raw JSON/SARIF/stdout/stderr descriptors, tree
digest and file counts matched the retained receipts. Both raw JSON analyzer,
rule contract and CEL checks and SARIF invocation/result counts validated.
All flagged files and root Skill matched the local source; the named
remote Git object was not available in this local mirror so the remote
source identity and clean-tree checks rely on the CI receipts, which report
PASS. Both original receipts stop at STALE_REVIEW before the later checks;
scanner exits remain 1. Both actual text and actual PDF negative controls
returned blocking status; the structural PDF negative checker failed as expected.

Both fresh scans preserve every HIGH/CRITICAL ID, rule, path, severity,
line and snippet from the prior reviewed raw source and runtime reports at
aa579f1 (prior source JSON SHA256
`490fc666403138f258d5293a9e3db3bc1357693bc58fe87943e82822e9015156`).
There are no new or removed blocking findings. Exact snippets matched the
actual file lines. 35 ledger entries retain their prior file SHA256; the
three changed identities were independently inspected:

- `core/planner/title.js:1`: `5ccefc48d713ed6ac9b8bdd06c319e55797f567c3fdeab1d3701e9b5b60d25fe` → `f8762d0f7df7c3e545f3021f692b0a4cefa0c9005d7451fa8aebc9e6ddaa6201`.
- `tests/test_security_preflight.py:455`: `1f290937a7c54a389e0b6bfa0e40b27e2b8637f05b0badd5a1b71188ed6c2eec` → `77af8f2c71c4f188109e68576facad1a42d5290b55052059cce6819957cbe41e`.
- `tests/test_security_preflight.py:479`: `1f290937a7c54a389e0b6bfa0e40b27e2b8637f05b0badd5a1b71188ed6c2eec` → `77af8f2c71c4f188109e68576facad1a42d5290b55052059cce6819957cbe41e`.

The title helper only changes stderr collection and memoization of the
secure-image-tier-unavailable fallback; slide text and font remain JSON
stdin to a fixed local Python helper. No shell or dynamically constructed
program is involved. The two test findings are AST string literals and
only member-count and release-version fixtures changed. Other process
findings were re-inspected at the exact source call sites: fixed executable
and argv, trusted local interpreter/PATH, and explicitly trusted optional
baseline checkout. Inline programs are repository-authored tests, not
interpolated user code. Inert fixture materialization and detector regexes
were independently confirmed with Python AST. The source-only hostile
document is hash-bound fixture data; the test verifies its instruction
does not execute; the runtime excludes it. No review extends beyond these
specific source bytes and reported locations.

The new root Skill's advisory planner reads JSON stdin and uses a fixed
registry and static matching rules; review only compares declared assets
and paths, does not open images or send data to a service, and reports
warnings. The opt-in editorial renderers perform text measurement and
native chart/table/layout generation using the existing renderer and
asset pipeline. The new native share and variance options validate
operands and totals and do not introduce dynamic command execution.
Release workflow version, package-count and parity-contract revisions
retain the security gate invocation, authorization and historical baseline
identities; this review **does not approve workflows or their results**.

With the updated exact ledger, the unchanged gate evaluator independently
matched 38 Source / 4 Runtime entries in each fresh raw report, with zero
remaining blocking text/code findings, zero applicable stale reviews,
and 34 source-only reviews not applicable to Runtime. Severity mutation
and duplicate findings were rejected in all four evaluations. This is
a scoped finding decision only; final-commit rescans and full receipt
verification are mandatory. Both public advisory reports separately
show PASS and zero findings; they are not waived. PDF policy, JavaScript
behavioral analysis, semantic analysis, CI, rehearsal, publication and
company-platform acceptance are outside this review. Native PowerPoint
visual acceptance is also separate.
