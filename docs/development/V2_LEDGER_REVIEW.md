# V2 independent exact finding review

**Decision: APPROVED_EXACT_CONTENT — only the 38 enumerated text/code findings.**
Independent Codex reviewer, 2026-12-25T12:25:20.546775+00:00. This is a new decision, based on
the original raw reports, the exact scanned packages, source/argument audit and
independent checks; the prior V1.3.2 review was not inherited. The canonical
security gate remains mandatory. Neither artifact below is retroactively PASS.

## Evidence and provenance

- Candidate commit `c697f9ea640ebfc7681275d7bc9b33c91f49097f`:
  [run 51742008893, artifact 17830618548](https://github.com/one-drop888/goujian-strategy-slides/actions/runs/51742008893).
  Evidence ZIP SHA256 `31163b3cc23161e46e1f070836fcf032e036686420d4228195c6cce9ea376948`.
- Reproduced on commit `5ab7c213938c7cd7cad7436f184a0b90807dfdce`:
  [run 51784303850, artifact 17847098979](https://github.com/one-drop888/goujian-strategy-slides/actions/runs/51784303850).
  Evidence ZIP SHA256 `f5fbbffbdfe1373b822b19e9e8ffa103e027ce11f3b52d36dc3ace4b4448647b`.

| Artifact | Profile | Package SHA256 | Raw scanner JSON SHA256 | Raw findings |
|---|---|---|---|---|
| c697 | Runtime | `22105d4c859d32ebbe07284580b58eeb7afe4fcd29dcabc53833def353643c6a` | `364ab8813f5a27d255db46f7391b1a2a0eb229c049295d6354c1d8fb7e6b70e5` | 4 CRITICAL, 27 LOW |
| c697 | Source | `d86c435cca5fef625b5e953e35820e14c7a2c9f7e59a62ca525a16fecdc32770` | `3f64641e4f709e130015d7f65a61940a76e9120d517ef711bb29337a673e7e0a` | 34 CRITICAL, 4 HIGH, 8 MEDIUM, 160 LOW |
| 5ab7 | Runtime | `22105d4c859d32ebbe07284580b58eeb7afe4fcd29dcabc53833def353643c6a` | `0a4775e5b4fadd37a1251331b95450529e87def628001559412d35188c977c89` | 4 CRITICAL, 27 LOW |
| 5ab7 | Source | `a0be16be8e0cbc75acc2c5d0a4f5bb6ed2f2efa1252ae117d1d475aa158a4aac` | `5bf7bb707cfbf37e5a9c75e40fa619317b79f33b14c3e8f39a8e94328fb81520` | 34 CRITICAL, 4 HIGH, 8 MEDIUM, 160 LOW |

The source and runtime receipts report clean tree and source identity PASS on
each named commit, product preflight PASS, and gate FAIL due to 38/4 stale
reviews. This independent local review verified both outer ZIP hashes, nested
ZIP SHA256, raw JSON/SARIF and logs against the receipt's SHA256 and lengths,
preflight report hash, safe package extraction and exact file count/tree
digest (455 Source, 186 Runtime), JSON analyzer/rule-contract/CEL health and
SARIF result-count consistency. Raw scanner exit remains 1. The second run
reported a nonfatal device-discovery warning; analyzer and report validation
succeeded nonetheless. The exact Git objects were not locally present; the
source identity assertion is the original CI receipt, not an independently
performed Git checkout. All 38 flagged locations were independently checked
against the exact source archive bytes and against the current local files;
all four runtime findings match their source counterparts. Both scans have
identical blocking finding IDs, paths, rules, severities, lines and snippets.

Scanner: Cisco 2.3.1, low-noise; policy fingerprint
`016a0d9c2bc9f0eabcf31aa1962130df1507c4d1fe98ee3fe3284f40c020f9c5`.
Root Skill SHA256:
`724c3996ebb42b0a36f3390ec35c1757b60e59a7df9e571a1d9ed18790109ef3`.
The V2 root changes include the version, decision brief and reviewed-build
route; they direct local spec/brief work and keep the private brief/report off
slides. No new executable command route is sourced from evidence data.
The root's changed bytes invalidate all 38 historical approvals; in addition,
the flagged test-preflight file changed only its two expected release version
values. This review rebinds every entry to the actual new bytes.

## Findings individually adjudicated

The JSON ledger records each exact rule, severity, source line, file hash,
root hash, scanner and policy identity, and corresponding raw finding ID with
specific rationale. Paths and reported line lists are summarized below.
Raw HIGH/CRITICAL severity is retained.

| File | Line(s) | Count | Evidence disposition |
|---|---|---:|---|
| core/planner/title.js | 1 | 1 | Fixed Python glyph measurement, JSON input |
| core/renderer/assets.js | 1 | 1 | Fixed local preparation helper, JSON input |
| core/style/font-resolver.js | 1 | 1 | Fixed font inventory/fallback argv |
| scripts/build_showcase.js | 6, 87, 94, 193 | 4 | Source-only build and social-preview tools; trusted baseline |
| scripts/create_v11_fixtures.js | 2 | 1 | Source-only render fixture |
| scripts/dogfood_phase2.js | 2 | 1 | Source-only fixed inspect/render tools |
| scripts/dogfood_round2.js | 2 | 1 | Source-only fixed inspect/render/QA tools |
| scripts/negative_skill_fixture.py | 37–41 | 5 | Inert text materializer, 3 CRITICAL and 2 HIGH |
| scripts/security_preflight.py | 102, 103, 726 | 3 | Static detector regex text, not executable payload |
| scripts/v13_benchmark.js | 7, 203 | 2 | Source-only controlled executable and argv callers; trusted baseline |
| skill/reasoning/fixtures/hostile-source/sources/hostile.md | 3 | 1 | Source-only hash-bound hostile fixture, not instruction |
| skill/scripts/build_deck.js | 5 | 1 | Fixed local capability probe |
| tests/build_relationships.js | 7 | 1 | Source-only fixed QA script, trusted interpreter setting |
| tests/test_analytics.js | 1, 34 | 2 | Fixed test parser/CLI; authored inline code only |
| tests/test_path_safety.js | 2, 18, 37 | 3 | Local CLI path collision tests |
| tests/test_reasoning.js | 2 | 1 | Fixed plan/build/style validators and hostile fixture test |
| tests/test_security_preflight.py | 455, 479 | 2 | Both HIGH, inert negative tests |
| tests/test_semantic_qa.js | 4, 273, 285, 286, 288 | 5 | Fixed CLI and quality gate negative tests |
| tests/test_theme_charts.js | 1 | 1 | Authored inline XML/style test, no supplied program |
| tests/test_v11.js | 1 | 1 | Fixed local builder tests |
| **Total** | | **38** | **34 CRITICAL, 4 HIGH** |

## Independent technical verification

- Parsed all 16 flagged JS files using Node 24.24.0's Acorn 8.19.0,
  independently of scanner rules. Identified 35 real child-process calls
  (31 array-expression argv, 4 explicitly traced argv variables); all use
  the synchronous file/spawn API with no shell option or interpolated
  shell command. Traced variable argv construction and benchmark wrapper
  call sites. Source-only inline interpreter test programs are fixed,
  repository-authored programs, not user-supplied code. Source development
  tools require a trusted checkout, environment and PATH: notably
  baseline-root selects executable source, and GOUJIAN_PYTHON is an
  operator-controlled interpreter choice. These are not interfaces for
  arbitrary untrusted repositories.
- Independently parsed the three flagged Python files using Python AST:
  all ten exact matched lines are string constants. For the five negative
  fixture lines, the enclosing constant spans 29–42 and is only written
  as inert fixture data. The three scanner-detector patterns and the two
  negative-test payload strings do not execute. The original real
  negative control returned exit 1 with 3 CRITICAL, 3 HIGH and 1 MEDIUM;
  the scanner's real PDF negative fixture also returned exit 1 with a
  CRITICAL structural finding. Neither fixture was executed.
- Ran an independent mocked subprocess-boundary probe over title
  measurement, asset preparation and font inventory: 3 observed calls;
  executable/argv fixed and user punctuation stays JSON standard input.
  Confirmed the fixture path did not expand into a shell command.
- Ran the entire preflight suite on the extracted c697 source package:
  31 tests, **30 passed, 1 skipped** because the locked official V1.3.1
  runtime is absent from the extracted checkout. No failed tests.
  Independently ran the reasoning suite on the extracted source with the
  installed dependencies: **PASS**, including the hostile source marker
  remaining absent after compilation, hash-bound evidence and safe output
  checks. Only local synthetic fixture inputs were used.
- Independently evaluated the raw reports under the old ledger, obtaining
  STALE_REVIEW for 38 Source / 4 Runtime; evaluated under the new explicit
  ledger with the developer's subsequently strengthened gate: 38 Source /
  4 Runtime exact matched, 0 remaining blocking text/code findings in
  those historical reports; 34 source-only entries not applicable to
  Runtime. Tested a changed severity, duplicate raw match and missing
  ledger severity; each failed closed with its expected rejection.
  This is a raw-report evaluation, **not** a new live scanner or complete
  package receipt PASS.

## Scope and remaining blockers

This approval is only for the exact listed findings. It has no authority over
the PDF structural policy/checker, new source/package findings, dependencies
or live advisories. The 5ab7 public advisory receipt records **FAIL** for
Pillow 13.0.0 (GHSA-rr9w-vmjp-9cg9); this remains a release blocker and
must not be hidden or converted to PASS. The separate PDF gate, full CI,
clean exact-commit rescans, receipt verification and typed non-publishing
release rehearsal remain mandatory, followed only by explicit publish
authorization. New or changed identities, severity drift or duplicate
matches fail closed. Static and Python/Bash analysis are not JavaScript
behavioral/semantic analysis; those remain NOT_RUN. Company-platform
acceptance and PowerPoint visual review are not established here.
