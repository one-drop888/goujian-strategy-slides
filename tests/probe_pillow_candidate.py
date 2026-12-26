"""Explicit source-only dependency experiment; not a production install or release approval.

Run using an isolated interpreter after verifying the exact candidate wheel digest.
The two one-pixel checks reflect Pillow's upstream regression for the integer boundary.
"""
import argparse
import hashlib
import importlib.metadata
import json
import zipfile
from pathlib import Path

CANDIDATE_VERSION = "13.1.0.dev0"
CANDIDATE_SHA256 = "e5389e00eede62d66372c342ec1f259f2a3637e762102feb630fecffb90c93de"
SOURCE_SHA256 = "df52016021bf423b62e56a09d5feb303d3ff429c320df4b2dbe7dff6bff25e05"


def verify_file(path, expected):
    observed = hashlib.sha256(path.read_bytes()).hexdigest()
    if observed != expected:
        raise ValueError("Candidate artifact digest does not match recorded evidence")
    return observed


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--wheel", required=True, type=Path)
    parser.add_argument("--source-archive", required=True, type=Path)
    parser.add_argument("--source-build-wheel-sha256", help="SHA256 emitted by the isolated pinned source build; not nightly evidence")
    args = parser.parse_args()
    wheel_sha = verify_file(args.wheel, args.source_build_wheel_sha256 or CANDIDATE_SHA256)
    source_sha = verify_file(args.source_archive, SOURCE_SHA256)
    distribution = importlib.metadata.distribution("Pillow")
    actual = distribution.version
    if actual != CANDIDATE_VERSION:
        raise ValueError("Not the recorded candidate Pillow version")
    # Bind the installed implementation to the verified wheel, not merely its version.
    with zipfile.ZipFile(args.wheel) as package:
        members = [item for item in package.infolist() if not item.is_dir()
                   and item.filename.startswith(("PIL/", "pillow.libs/"))]
        if not members or not any(item.filename.startswith("PIL/_imagingmath.") for item in members):
            raise ValueError("Recorded wheel is missing native implementation files")
        for item in members:
            installed = distribution.locate_file(item.filename)
            if installed.read_bytes() != package.read(item):
                raise ValueError("Installed candidate differs from verified wheel: " + item.filename)
    from PIL import Image, ImageMath

    minimum = -(2 ** 31)
    left = Image.new("I", (1, 1), minimum)
    right = Image.new("I", (1, 1), -1)
    quotient = ImageMath.lambda_eval(lambda operands: operands["a"] / operands["b"], a=left, b=right)
    remainder = ImageMath.lambda_eval(lambda operands: operands["a"] % operands["b"], a=left, b=right)
    if (quotient.getpixel((0, 0)), remainder.getpixel((0, 0))) != (minimum, 0):
        raise ValueError("Upstream boundary regression failed")
    print(json.dumps({
        "scope": "isolated candidate functional check, not release clearance",
        "candidate_kind": "source-build experiment" if args.source_build_wheel_sha256 else "recorded nightly wheel",
        "version": actual,
        "wheel_sha256": wheel_sha,
        "upstream_source_archive_sha256": source_sha,
        "installed_implementation_files_matched": len(members),
        "boundary_regression": "PASS",
    }, sort_keys=True))


if __name__ == "__main__":
    main()
