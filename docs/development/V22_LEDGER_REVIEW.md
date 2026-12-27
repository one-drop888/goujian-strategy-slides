# V2.2 independent exact finding review

**APPROVED_EXACT_CONTENT** for the 38 findings below. Independent Codex review
at 2026-12-27T10:30:45.972461+00:00, against `9e9cb523d19f5c9cdc35cf8e6b5c96fd7621d739` and baseline
`v2.1.0` (`9f8756ec529570987f6b2fc81b9ad938795e0526`).
The four Runtime findings are a subset of Source. All original receipts
remain **FAIL** with `STALE_REVIEW`. The scanner exited 1 in each run.

## Evidence

I downloaded both outer ZIPs independently, checked the GitHub SHA256
digests and compared every archived file with the local evidence.

- [Push 52093504300, artifact 17969911337](https://github.com/one-drop888/goujian-strategy-slides/actions/runs/52093504300/artifacts/17969911337) SHA256 `6584cf3f803050a71e72ba6036ecc05d72526dc90cd7493e023e5a66eaedbee3`.
- [PR #12 run 52093553704, artifact 17969752694](https://github.com/one-drop888/goujian-strategy-slides/actions/runs/52093553704/artifacts/17969752694) SHA256 `d4e5f9e7f2652fb03ff793f10efe8b22f037fdc3d9a43db3653e2c7fd88a96bd`.

| Run | Profile | Archive SHA256 | JSON SHA256 | SARIF SHA256 | Files | Raw findings |
|---|---|---|---|---|---:|---|
| push | runtime | `676109f1a94ecf221a787815e1333bbce0f79d52906bcfa63dc9d22a0e9717ed` | `e554f05897ea124d27ffc9019b68bb9311e3dcac8864f28e23f3582970f62242` | `87d6548e86b3cd0c404ef3ed2475d63471d2a76f7710a900ba1fc0c45afc4fc7` | 193 | 4 CRITICAL, 27 LOW |
| push | source | `45cb31a099e23c317b95e9c9cc03bba0338bc5d8473403efcae42b03092ea0be` | `b562d0f78f7e3bb4b2ec61682bd08d8b3b079fab7f49506d7b725ba379768e10` | `0d33fabc04a67b6e1e684e3c8d7582be20e7b6ba4b2e8422beb36e5e5e64791b` | 471 | 34 CRITICAL, 4 HIGH, 8 MEDIUM, 160 LOW |
| pr | runtime | `676109f1a94ecf221a787815e1333bbce0f79d52906bcfa63dc9d22a0e9717ed` | `ffa4fa465a1ca4899d3af8b6341aafb0c1993787fd87421f72ccd79331c71d5a` | `a82edbadb6443fcd6be8efa2ba458d428c9b5aa9bcefd79ba5b5e936a1d27bc7` | 193 | 4 CRITICAL, 27 LOW |
| pr | source | `45cb31a099e23c317b95e9c9cc03bba0338bc5d8473403efcae42b03092ea0be` | `75f94ae2a2f4b80ac59812b3341af94b918d98bd38b9474b46851796a72584b7` | `60245cb6f376308f007ecb617faf11d0f32bb3bb8ea612383d1239f24c0dc179` | 471 | 34 CRITICAL, 4 HIGH, 8 MEDIUM, 160 LOW |

Both runs identify the candidate commit. I checked receipt hashes against
provenance, snapshot and archive hashes and sizes, preflight reports and
all four scanner report and log descriptors per profile. The gate's safe
extraction, tree digest and source identity check matched each receipt.
Every member matched its Git blob, including the Runtime package mapping.
The original clean-tree observations come from CI.

The unmodified gate validated the raw analyzer, rule contract, CEL and SARIF
invocation and count evidence. Each blocking finding matched the JSON and
SARIF ID, rule, path, line, severity and snippet. The snippet matched the
trimmed source line. Both runs agreed on the complete blocking records.
The original ledger matched the V2.1 baseline. All 38 IDs and locations
were already recorded there. The original scanner, policy, fingerprint
and lock pins were retained.

- Root Skill SHA256 changed from `d50231c76179ae9841ef8c9eae3eb07bc1332642519103e74cfe0ecf9dac884c` to `d0b2bad536efa7578f9d972c30dd044b91b49d35b870cf26c24cbe4db147a072`.
- Only `tests/test_security_preflight.py` changed among the flagged files.
  Its SHA256 changed from `77af8f2c71c4f188109e68576facad1a42d5290b55052059cce6819957cbe41e` to `a7b272a79af6aa91ba148be7bdbfd70f34abff9da2cb681e3568fce4a9509ec2`.
  The diff updates package counts and version fixtures. Both flagged shell
  strings remain intact. The other 36 file bindings are unchanged.
- Cisco Skill Scanner 2.3.1, low-noise fingerprint `016a0d9c2bc9f0eabcf31aa1962130df1507c4d1fe98ee3fe3284f40c020f9c5`.

## Entry points and limits

The root Skill directs local JSON planning and review. The new
`--rules` branch prints fixed registries. The contextual planner selects
own registry keys, bounds page counts and checks relation and panel inputs.
The advisory review compares asset paths as strings. The planner echoes
the handoff question and may return user intent text. Keep its stdout private.

The new panel renderer uses fixed modules, bounded layout choices, native
shapes and the existing chart, image and measurement paths. The new claim
ancestry check detects cycles. Wording checks use allowed text pointers.
Locked values are compared with the previous spec through own-property
lookups. Reviewed builds require CHECKED and pass the spec, brief and
previous paths to the existing output collision checks.

The deck validator rejects the four named private fields at the root.
The forbidden-term check searches serialized slides only. Keep private
briefs, reports and raw handoffs outside the deck and repository. Review
notes, metadata and sidecars separately. The local process review assumes
trusted PATH, interpreter overrides, asset and profile paths, output
locations and optional baseline checkout. The existing asset resolver can
resolve paths outside the spec directory. Use only authorized local inputs.

## Individual decisions

Each row is approved only for its exact ledger identity. I checked the
JavaScript process call sites, Python AST string locations and hostile
fixture binding. The ledger pins the file and root hashes for each row.

| Severity | File and line | Finding ID | Basis |
|---|---|---|---|
| CRITICAL | `core/planner/title.js:1` | `COMMAND_INJECTION_JS_CHILD_PROCESS_32db186c1e` | The title helper passes glyph data, font and size as JSON stdin to a fixed Python helper. Its font lookup uses a separate argv without a shell. The measurement fallback does not execute error text. |
| CRITICAL | `core/renderer/assets.js:1` | `COMMAND_INJECTION_JS_CHILD_PROCESS_f31936c683` | The asset helper sends JSON to a fixed Python script, which checks raster format and pixel count and writes a generated temporary PNG. File selection requires trusted declared asset paths. |
| CRITICAL | `core/style/font-resolver.js:1` | `COMMAND_INJECTION_JS_CHILD_PROCESS_1dc131e372` | Font inventory and fallback use fixed fc-list and fc-match arguments. Font preferences are compared against the inventory in memory. |
| CRITICAL | `scripts/build_showcase.js:6` | `COMMAND_INJECTION_JS_CHILD_PROCESS_b5b0da4bb9` | The showcase imports spawnSync for the three explicit local launches reviewed below. Source only. |
| CRITICAL | `scripts/build_showcase.js:87` | `COMMAND_INJECTION_JS_CHILD_PROCESS_dec6dad235` | The benchmark command uses the current Node interpreter and fixed script. Output and optional trusted baseline paths are separate arguments. |
| CRITICAL | `scripts/build_showcase.js:94` | `COMMAND_INJECTION_JS_CHILD_PROCESS_d42cd5705a` | The relationship build uses the current Node interpreter, fixed fixture builder and a separate output directory argument. |
| CRITICAL | `scripts/build_showcase.js:193` | `COMMAND_INJECTION_JS_CHILD_PROCESS_0f85e8780d` | The preview composer uses the fixed Python script. Each label, path and page tuple is an argv entry passed as data. |
| CRITICAL | `scripts/create_v11_fixtures.js:2` | `COMMAND_INJECTION_JS_CHILD_PROCESS_10223af316` | Fixture generation passes local file, directory and fixed DPI to the repository render helper via explicit Python argv. |
| CRITICAL | `scripts/dogfood_phase2.js:2` | `COMMAND_INJECTION_JS_CHILD_PROCESS_dae90999d4` | Phase two checks use the repository inspector and renderer with explicit file, report and render arguments. |
| CRITICAL | `scripts/dogfood_round2.js:2` | `COMMAND_INJECTION_JS_CHILD_PROCESS_a90c393fc9` | Round two uses the local renderer, quality gate and inspector. The commands receive separate paths and fixed flags. |
| CRITICAL | `scripts/negative_skill_fixture.py:37` | `COMMAND_INJECTION_EVAL_731ab7fe33` | The evaluation expression is literal negative-control data in UNSAFE_SAMPLE. The generator only writes the sample as text. |
| CRITICAL | `scripts/negative_skill_fixture.py:38` | `COMMAND_INJECTION_EVAL_633b6daa32` | The dynamic execution sample is inside UNSAFE_SAMPLE. The materializer writes inert test content to an empty directory. |
| HIGH | `scripts/negative_skill_fixture.py:39` | `COMMAND_INJECTION_SHELL_TRUE_3a44d841a2` | The system call is a literal scanner control in UNSAFE_SAMPLE. The generator never launches it. |
| HIGH | `scripts/negative_skill_fixture.py:40` | `COMMAND_INJECTION_SHELL_TRUE_6d357878d2` | The shell flag is text in UNSAFE_SAMPLE, written by the fixture generator solely for static scanning. |
| CRITICAL | `scripts/negative_skill_fixture.py:41` | `DATA_EXFIL_HTTP_POST_dd4d2db295` | The apparent POST and secret lookup belong to the same inert string. The fixture generator performs no secret lookup or network request. |
| CRITICAL | `scripts/security_preflight.py:102` | `COMMAND_INJECTION_EVAL_bb8cb665cc` | The static preflight compiles a pattern for child-process execution syntax. The string is a regular expression. |
| CRITICAL | `scripts/security_preflight.py:103` | `COMMAND_INJECTION_EVAL_b498ec84b4` | The second preflight pattern matches chained call syntax. The regex is used to inspect source text. |
| CRITICAL | `scripts/security_preflight.py:726` | `COMMAND_INJECTION_EVAL_e2dad553b3` | The alias detector escapes the name before compiling its regex. It builds a search pattern for source text. |
| CRITICAL | `scripts/v13_benchmark.js:7` | `COMMAND_INJECTION_JS_CHILD_PROCESS_8f03c9b0c2` | The source-only benchmark imports spawnSync for the reviewed wrapper. Call sites select fixed Python, Node, montage and git commands. |
| CRITICAL | `scripts/v13_benchmark.js:203` | `COMMAND_INJECTION_JS_CHILD_PROCESS_1eca771205` | The wrapper takes argv arrays and never enables a shell. Optional baseline scripts execute from a developer-selected trusted checkout. Logs are diagnostic text. |
| CRITICAL | `skill/reasoning/fixtures/hostile-source/sources/hostile.md:3` | `YARA_prompt_injection_generic_ba9ae42966` | The hostile instruction is a synthetic source fixture pinned by its plan. The reasoning test checks that the marker is absent after compilation. The Runtime manifest excludes this data. |
| CRITICAL | `skill/scripts/build_deck.js:5` | `COMMAND_INJECTION_JS_CHILD_PROCESS_f4f653774b` | The deck CLI probes the fixed Python capability module with no spec arguments. It then handles the JSON spec through the local renderer. |
| CRITICAL | `tests/build_relationships.js:7` | `COMMAND_INJECTION_JS_CHILD_PROCESS_2e6ed5dad5` | The relationship test runs the local quality gate with explicit argv. GOUJIAN_PYTHON and the default interpreter must be trusted developer configuration. |
| CRITICAL | `tests/test_analytics.js:1` | `COMMAND_INJECTION_JS_CHILD_PROCESS_7334f36373` | The analytics tests use a fixed inline Python ZIP/XML reader with the output path in argv. The other launch is the local analyzer collision test. |
| CRITICAL | `tests/test_analytics.js:34` | `COMMAND_INJECTION_JS_CHILD_PROCESS_fd3e4296ca` | The local analyzer receives two temporary paths. The test asserts a rejected sidecar collision and checks source bytes. |
| CRITICAL | `tests/test_path_safety.js:2` | `COMMAND_INJECTION_JS_CHILD_PROCESS_2077a566e6` | The path tests import spawnSync to check analyzer rejection of input and output aliases with temporary files. |
| CRITICAL | `tests/test_path_safety.js:18` | `COMMAND_INJECTION_JS_CHILD_PROCESS_66fe150f70` | The first analyzer invocation passes local input and output paths as distinct arguments to the fixed script. |
| CRITICAL | `tests/test_path_safety.js:37` | `COMMAND_INJECTION_JS_CHILD_PROCESS_d8bb9528f2` | The second analyzer invocation tests a path collision using the same fixed script and distinct arguments. |
| CRITICAL | `tests/test_reasoning.js:2` | `COMMAND_INJECTION_JS_CHILD_PROCESS_e4b405906b` | Reasoning tests invoke local build, style, validation and compilation scripts with fixture paths. Hostile document text is read as evidence data. |
| HIGH | `tests/test_security_preflight.py:455` | `COMMAND_INJECTION_SHELL_TRUE_a040af9db6` | The shell sample is an AST string literal passed to the preflight detector in a negative test. The test parses the sample across profiles. |
| HIGH | `tests/test_security_preflight.py:479` | `COMMAND_INJECTION_SHELL_TRUE_110910d57f` | The shell syntax is an AST string literal added to a test ZIP for rejection by static preflight. No test invokes the sample. |
| CRITICAL | `tests/test_semantic_qa.js:4` | `COMMAND_INJECTION_JS_CHILD_PROCESS_82ddeef380` | The semantic regression suite imports spawnSync for fixed local CLI and quality gate rejection tests. |
| CRITICAL | `tests/test_semantic_qa.js:273` | `COMMAND_INJECTION_JS_CHILD_PROCESS_8ade6c330a` | The semantic CLI receives literal arguments including a deliberately unsupported network option to test refusal. |
| CRITICAL | `tests/test_semantic_qa.js:285` | `COMMAND_INJECTION_JS_CHILD_PROCESS_45946f24eb` | The semantic CLI test passes colliding output paths to a fixed script and asserts a nonzero exit. |
| CRITICAL | `tests/test_semantic_qa.js:286` | `COMMAND_INJECTION_JS_CHILD_PROCESS_11d885e81f` | The Python quality gate receives fixture paths and colliding output arguments to verify rejection. |
| CRITICAL | `tests/test_semantic_qa.js:288` | `COMMAND_INJECTION_JS_CHILD_PROCESS_d82079676c` | The hard-link regression invokes the fixed Python QA script and checks that the source and original PPTX remain intact. |
| CRITICAL | `tests/test_theme_charts.js:1` | `COMMAND_INJECTION_JS_CHILD_PROCESS_f9ba63ca1a` | The chart tests use fixed Python XML parsing with stdin and a repository-authored Node style probe. The local module path is JSON-quoted in the probe. |
| CRITICAL | `tests/test_v11.js:1` | `COMMAND_INJECTION_JS_CHILD_PROCESS_827bbbb7bd` | The V1.1 tests call the fixed local deck builder with paths as arguments for same-path refusal and capability reporting. |

## Verification

I evaluated all four retained reports with the updated ledger and unchanged
gate. Each Source report matched 38 entries. Each Runtime report matched
4 entries with 34 source-only entries inapplicable. All four evaluations
had zero applicable stale reviews and zero unreviewed blocking findings.
In-memory duplicate and severity-change probes were rejected in each case.

Both runs separately recorded zero findings for 128 advisory coordinates.
The text and PDF negative scanner controls returned CRITICAL and exit 1.
The PDF negative checker returned FAIL and exit 1. This decision covers
only the listed findings. It grants no PDF, advisory, CI, release or
platform approval. JavaScript behavioral and semantic analysis remain
NOT_RUN. The final commit requires fresh scans and full receipt verification.
