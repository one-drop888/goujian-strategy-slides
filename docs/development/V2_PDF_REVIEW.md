# V2 independent PDF structural policy decision / 独立 PDF 结构策略决定

**Decision: APPROVED (narrow scope only), independently reviewed at 2026-12-25T12:25:39Z.**

This is a fresh independent review of the changed V2 checker/parser and PDF exception binding, not inheritance of the V1 release PASS. The previously pending policy remained blocking throughout the tests below. Only this document and the policy approval fields were changed by this reviewer. No source approval ledger, raw finding severity, scanner report or release workflow was edited by this reviewer.

## Exact reviewed identities

- Policy: `PDF_STRUCTURAL_OPENACTION_XYZ_LOCAL_PAGE_V1`; rule `PDF_STRUCTURAL_THREAT`, raw severity `HIGH`, detected-keyword map exactly `{"/OpenAction": 1}` with an actual JSON integer 1, whole-file location.
- Checker 1.0.1: `187ec0880c6992db96b28803058a36c1618e38679dfed1e34394874c12b2902b` (SHA256 of `scripts/pdf_structural_check.py`).
- Isolated pypdf 7.4.2 official wheel pin: `50c057d2928b337757944aff50d9da4f72666381f9f94f3684f490f1380bd3f7`; requirements-file SHA256 `89542e0fceb7a2528b9d8892e4e57a55c5c93f39708ba38f41e77f7cf3ca421d`. The local hash-locked parser environment was used and its installed pypdf version verified.
- Final reviewed scan/verify implementation SHA256: `911f7bd2f24153fbcdb517daec39b90e62d1b2adfa419453207b12bad930c137` (`scripts/scan_skill_package.py`).
- PDF suite SHA256: `23c727d2e5c08dbc1c6f61b9eab34e798b57631707a9a0654896112065764528` (`tests/test_pdf_structural_review.py`).
- Approved policy file SHA256: `51e134d8aeb01aab1e44ddb4072aebd691238061979e9ca246140476b448bae2`.

## Independent review and negative controls

Reviewed the source from scanner report validation and ordered findings through selection, bounded parser launch, strict graph facts, classification, receipt evidence, and verify recomputation. The actual-integer keyword predicate is enforced in the gate, checker policy binding, and fact validation. A finding is bound by its raw ordered index in addition to ID, path, file hash, rule, severity and location. A duplicate ID/path therefore cannot grant an unrelated HIGH or CRITICAL finding a PDF exception. Apply requires an unreviewed blocking finding and exact adjudication count; verify requires the same per-index results, recomputed exact facts, complete ordered summary agreement, and rejects evidence attached to ineligible findings. Separate line-bound ledger hardening makes severity drift and repeated use of the same approval fail closed.

- Independently ran all 50 real-parser PDF tests: 50 PASS, including strict parsing, dangerous and unused objects, compressed objects, inert action fixture, hash mismatch, encryption, malformed xref, resource limits, spoofed fields, policy pending, scan/verify, and collision/typed-count regression cases.
- Independently ran 103 gate, advisory and workflow tests during review: 96 PASS and 7 explicitly SKIPPED because release-rehearsal dist evidence was not supplied. The final separate ledger-hardening change was then independently inspected and the 13 selected PDF policy/scan/verify and severity-drift/duplicate-approval tests rerun on the final implementation: 13 PASS.
- Independently probed forged facts with boolean and floating-point keyword counts; both were rejected. Boolean, floating-point, negative, out-of-bounds and duplicate raw finding indexes, CRITICAL index substitution and wrong-rule substitution were all rejected. Mixed same-ID/path findings selected only the actual integer HIGH records; pending status still blocked them.
- Independently created three inert indirect-value negative PDFs in private temporary storage. An indirect embedded-file type, indirect attachment subtype, and indirect named-action subtype all failed the checker. They were not rendered, opened in a viewer or executed.

## Fixed-hash proof of all 21 candidate showcase PDFs

- Evidence artifact: GitHub Actions run [51744422486](https://github.com/one-drop888/goujian-strategy-slides/actions/runs/51744422486), artifact ID 17832503321, `complete-21-pdfs.zip`.
- Artifact SHA256 independently recomputed: `f51780c3846641793e46ac673eecde24ac16dbe5d49f43dc03b4db0ebc782047`.
- Inventory and showcase manifest name candidate commit `74bb867a0ca628210e880eece8f4997b75a25fdf`, version 2.0.0, baseline `fb55b1cc92e52923027c2a5ad405d3ee92b42f25`. The manifest explicitly reports a dirty development checkout; this is proof of the specific evidence bytes and engine fingerprint, not proof of clean release-tree identity.
- The engine fingerprint aggregate `bfdf7a6ec45bc1de7e1d015591c5bcbb24713f10b5e4de3604c2175e111dca15` was independently recomputed from the 167 recorded file/hash rows in artifact order. Comparing each row to the current checkout found only the two release-security scripts changed (`scripts/pdf_structural_check.py` and `scripts/scan_skill_package.py`); no renderer change was found in that inventory.
- The ZIP contained exactly the 21 PDFs named by the inventory; every member SHA256 matched before bounded parsing with the final checker 1.0.1. All 21 facts passed without parser warnings or object errors, with exact local-page destination arrays and zero dangerous hits. Total object count **6,932**; total pages **178**; largest object count **1,037**. The pending policy itself was not treated as a release PASS, and no scanner verdict was fabricated.

| PDF path (relative to v1.3-showcase) | SHA256 | Objects | Pages |
|---|---|---:|---:|
| gallery/corporate/render/deck.pdf | `bc3ca2986ee51923c26ec5509ec7ca4ec0cabd03b83c86ff977b6bd164f3a78d` | 490 | 12 |
| gallery/dark-executive/render/deck.pdf | `7f680c954b0f881592a8f5213d83208d55b9b96e2447799128c136075e8ef0bb` | 501 | 12 |
| gallery/executive-dense/render/deck.pdf | `e2ea1e64552de663bcb3a2ade87931e360d4c24e74b2d05ab41e16663b907683` | 490 | 12 |
| ledger/render/deck.pdf | `dcbfbb7e2e0725ca9b8d4ddd207f697d41e288f26e070883110f0e500b1509c9` | 212 | 5 |
| matrix/render-dark/deck.pdf | `3911cf9c433b2f0e557cf31bcb6d3434626439b9dcdb7679e4bacbae2e35d551` | 1037 | 36 |
| matrix/render-light/deck.pdf | `d161f4b294f0f9243a137fb71f2127082183cca1d09d8acf7e6e59147484801b` | 1001 | 36 |
| matrix/supplemental/render/deck.pdf | `9158aff85a172ca132f90dcd0f8948773d8477362bb76b554dcdff949d44e4e5` | 131 | 3 |
| relationships/render/branch-swimlane-dark/deck.pdf | `6fc6133bf28f821b9fd7cca752592afd41fbda195b28395d5407f6e6a9e1abf5` | 102 | 1 |
| relationships/render/branch-swimlane-light/deck.pdf | `a6087e9752c3fbe038e04f7dce9a6a65d485ff4e83b97e2cd793e52207d514fa` | 102 | 1 |
| relationships/render/dated-timeline-close-dark/deck.pdf | `300a8f30d37e34fba94c7443731d57d95fcce2b2852efaa74ba872ebd6ea33c2` | 69 | 1 |
| relationships/render/dated-timeline-close-light/deck.pdf | `642d974495fb0feb93e83dec90ceb4557ccca88d17f84442b66cbfc19eab78e5` | 69 | 1 |
| relationships/render/dated-timeline-dark/deck.pdf | `0fe23cedfc84ac7fa499a5d3ab904d8b70e8527b4ed902626f72d27d3d148f52` | 90 | 1 |
| relationships/render/dated-timeline-light/deck.pdf | `7f03b22b51ab74bad42535df6fb54542f2b02a9244d238e869e1c1b1ac87cdbd` | 90 | 1 |
| relationships/render/roadmap-dark/deck.pdf | `a63cd343f536deea5f4930d00a01359b14d1ef3ddeff9b8fa3072b7f9c0739ba` | 68 | 1 |
| relationships/render/roadmap-light/deck.pdf | `6e8eeedb5e32074632ac9017c1fba487ec2a5ac1a8133eff32863650c7380a0a` | 68 | 1 |
| scenarios/business-performance/after/deck.pdf | `a4e62ba15ea74b5e2a980c61c56cfca40542512ddcdd5dd7be48bff42de0a8d8` | 397 | 9 |
| scenarios/business-performance/before/deck.pdf | `1ade01851ae6cac0a6632bd3ed3a66f6f02a260a23b7251414c020269de6cd28` | 397 | 9 |
| scenarios/project-analytics/after/deck.pdf | `6dec849a3412928e97002e4b64a79f75898749c58a37a09098619a1320eb80ad` | 391 | 8 |
| scenarios/project-analytics/before/deck.pdf | `ed812c0736928fc901f3909027abe0d27c9d0c207bc2259f928f5cf0bc87d57b` | 391 | 8 |
| scenarios/sales-conversion/after/deck.pdf | `a182324287e51b3eee373f181339ce149a9061986a387a6adfb3645983104562` | 418 | 10 |
| scenarios/sales-conversion/before/deck.pdf | `c7f9482fa53dc1f0fea0c8eb65e8a335bf6146a32a6390d2a9f0ec6c03213e20` | 418 | 10 |

## Boundaries and next gate

Approval covers only deterministic, content-bound structural adjudication of the exact reviewed rule and checker/parser/policy identities, not a general PDF-safety finding. Any changed checker/parser/policy needs a fresh independent review; new or altered PDF bytes must be reparsed and facts revalidated under the approved policy. Raw HIGH findings and raw JSON/SARIF remain retained unchanged, and all other HIGH/CRITICAL findings remain subject to the existing exact review ledger.

No PDF rendering or execution analysis, JavaScript behavioral or semantic/LLM analysis, or company-platform security acceptance is claimed. These are NOT_RUN or NOT_VERIFIED as applicable. No final live Cisco scan, current advisory clearance, clean-release receipt re-verification, protected CI, non-publishing rehearsal or publish success is asserted by this approval. In particular, an unresolved upstream Pillow advisory remains a separate release blocker; the release gate must continue to fail closed. Rebuild and validate the final clean commit and all three archives with the full release security gate; publication is not authorized by this decision.

**中文结论：** 仅批准固定版本、固定哈希的 PDF 结构裁定策略；21 份候选 PDF 的精确字节经独立限资源解析复验全部通过。保留原始 HIGH 与 JSON/SARIF，不豁免其他规则，不代表通用 PDF 安全、公司平台验收或正式发布通过。Pillow 上游未解决的公告依然单独阻断发布；最终干净提交必须重新执行完整门禁及不发布演练。
