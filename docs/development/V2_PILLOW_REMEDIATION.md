# V2 Pillow remediation experiment

**Status: fixed-upstream source experiment PASS on Linux Python 3.11 and 3.14 (run 51791271988). Production integration is a new candidate subject to all existing gates and independent review. This is not release approval.**

## Verified upstream facts, 2026-12-25

- [GHSA-rr9w-vmjp-9cg9](https://github.com/advisories/GHSA-rr9w-vmjp-9cg9) lists Pillow <=13.0.0 as affected, no stable patched version. The affected signed integer math path can terminate a process.
- [Upstream fix](https://github.com/python-pillow/Pillow/commit/f1d7ae17507a9131ee5f7599dd045a6ef4d40e08) merged November 27. GitHub reports a verified commit. The downloaded archive SHA256 is `df52016021bf423b62e56a09d5feb303d3ff429c320df4b2dbe7dff6bff25e05`. Its version is genuinely 13.1.0.dev0; the immediately preceding source has the same version but not the fix, so a version-only substitution is insufficient.
- The public scientific-python-nightly-wheels Pillow CPython 3.12 x86_64 manylinux wheel uploaded 2026-12-25 01:34:33 UTC has SHA256 `e5389e00eede62d66372c342ec1f259f2a3637e762102feb630fecffb90c93de`. Local isolated installation with no index and no dependencies was verified against 132 implementation members in that wheel; the upstream one-pixel integer boundary regression passed. This proves behavior of those exact wheel bytes only. The nightly filename is reused and not a durable install source.
- OSV live package query for 13.1.0.dev0 and commit query for the fixed source each returned no results. The production 13.0.0 query still reports the advisory. The empty results do not substitute for exact source and installed-byte verification.

## Product usage and alternatives

The production source has no explicit import or invocation of the affected math module. Normal raster preparation accepts PNG/JPEG/WEBP and uses crop, masking, compositing and contrast; font operations use glyph advances. A local test with the affected module unavailable passed the contrast/protected-evidence test, glyph measurement and text-height estimate. A wider standalone test invocation lacked generated PPTX fixtures and is not counted as a pass. These observations are not proof of universal non-reachability or immunity to other issues.

Replacing Pillow with a different raster and font stack would modify image semantics, text layout and historical pixel parity. A fixed official source build preserves the Pillow API but introduces build-time and native-library obligations. No new dependency is approved for product installation here.

## Reversible, isolated implementation experiment

The read-only workflow `.github/workflows/pillow-source-experiment.yml` fetches the exact public upstream archive by commit and verifies its SHA256 before a build. It checks public version and commit coordinates as well as the two hash-locked build dependencies, disables implicit build-dependency resolution, validates actual native image/font features, checks installed implementation bytes against the built wheel, exercises full product tests and benchmarks on both declared secure Linux tiers. It does not publish a dependency or change the production requirements. Its results are evidence only, not a substitute for the permanent release gate.

Before promoting the source route: require durable source identity, reproducible installation, strict installed-provenance validation, established platform compatibility, native library risk assessment, new independent reviews, the complete existing live advisory and package security gates, freshly generated previews, all historical/installed parity contracts, and a non-publishing release rehearsal. Never permit mutable nightly bytes, change a dependency name/version to evade detection, or suppress the original advisory.

## Production candidate

The user authorized fixed official source installation. The production manifest now binds the exact upstream archive, and both Bootstrap and CI use the same source installer. PEP610 provenance, native features and actual fixed integer regressions are checked; the live advisory graph queries the public package version, Git commit and build tool versions. Re-run previews, complete independent package review, all three CI tiers, live advisory and release rehearsal before publishing.

The isolated experiment is historical evidence at commit `e855088bbd4db2a778e8ed34729a1760980a2a3b`. Its locally installed wheel is deliberately not accepted by the new production source-provenance check. For current validation use the production CI and installer, not a wheel-only replay of the historical experiment.
