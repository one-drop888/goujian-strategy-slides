"""Source-bound optional secure image/render tier (Python >= 3.11).

The core spec/geometry/inspection tier works without Pillow. The pre-release
source version alone is insufficient: the exact upstream fix, archive digest,
build tools and actual installed PEP 610 provenance must match.
"""
import argparse
import importlib.metadata
import importlib.util
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

MIN_PYTHON_SECURE = (3, 11)
MIN_PILLOW = (13, 1, 0)
PILLOW_VERSION = '13.1.0.dev0'
PILLOW_COMMIT = 'f1d7ae17507a9131ee5f7599dd045a6ef4d40e08'
PILLOW_SHA256 = 'df52016021bf423b62e56a09d5feb303d3ff429c320df4b2dbe7dff6bff25e05'
PILLOW_URL = 'https://codeload.github.com/python-pillow/Pillow/tar.gz/' + PILLOW_COMMIT
SECURE_PILLOW_REQUIREMENT = 'Pillow @ ' + PILLOW_URL + '#sha256=' + PILLOW_SHA256 + ' ; python_version >= "3.11"'
BUILD_TOOLS = (
    ('setuptools', '84.2.1', 'ca140b45d5325a9478f880e351484f62fef15f336462e449ca0c03c873d589c2'),
    ('pybind11', '3.1.0', 'b8488090f8acffbcb6b5d6a85571a6827a0a2981ffb75e5a0b27b87c4a6b7dd0'),
)
BUILD_REQUIREMENTS = tuple(f'{name}=={version}; python_version >= "3.11" --hash=sha256:{digest}'
                           for name, version, digest in BUILD_TOOLS)
SECURE_PILLOW_LICENSE = 'MIT-CMU'
NATIVE_FEATURES = ('jpg', 'zlib', 'freetype2', 'webp', 'libtiff', 'littlecms2', 'raqm')


class SecureDependencyError(RuntimeError):
    pass


def version_tuple(value):
    match = re.search(r'(\d+)\.(\d+)\.(\d+)', str(value or ''))
    return tuple(int(part) for part in match.groups()) if match else None


def version_text(value):
    return '.'.join(str(part) for part in value) if value else None


def python_version():
    return tuple(sys.version_info[:3])


def source_provenance_matches(data):
    if not isinstance(data, dict) or data.get('url') != PILLOW_URL:
        return False
    archive = data.get('archive_info')
    if not isinstance(archive, dict):
        return False
    hashes = archive.get('hashes')
    return (isinstance(hashes, dict) and hashes.get('sha256') == PILLOW_SHA256
            and archive.get('hash', 'sha256=' + PILLOW_SHA256) == 'sha256=' + PILLOW_SHA256
            and 'dir_info' not in data and 'vcs_info' not in data and 'subdirectory' not in data)


def pillow_version():
    """Return observed distribution version and provenance error, if any."""
    try:
        dist = importlib.metadata.distribution('Pillow')
    except importlib.metadata.PackageNotFoundError:
        return None, None
    except Exception as error:
        return None, str(error)
    try:
        if dist.version != PILLOW_VERSION:
            return dist.version, 'version is not the approved source version'
        if not source_provenance_matches(json.loads(dist.read_text('direct_url.json') or '{}')):
            return dist.version, 'fixed upstream source provenance is missing or mismatched'
        spec = importlib.util.find_spec('PIL')
        if not spec or not spec.origin or Path(spec.origin).resolve() != Path(dist.locate_file('PIL/__init__.py')).resolve():
            return dist.version, 'imported implementation does not match the verified distribution'
        from PIL import features
        missing = [name for name in NATIVE_FEATURES if not features.check(name)]
        if missing:
            return dist.version, 'required native capabilities missing: ' + ', '.join(missing)
        return dist.version, None
    except Exception as error:
        return dist.version, 'source provenance cannot be verified: ' + str(error)


def pillow_is_secure(version=None, provenance=False):
    return version == PILLOW_VERSION and provenance is True


_UNSET = object()


def secure_image_status(python=None, pillow=_UNSET, provenance=False):
    """Return AVAILABLE only for the exact approved source-bound installation."""
    python = tuple(python or python_version())[:3]
    if pillow is _UNSET:
        pillow, error = pillow_version()
        provenance = error is None
    python_ok = python >= MIN_PYTHON_SECURE
    pillow_ok = pillow_is_secure(pillow, provenance)
    if not python_ok:
        status = 'UNAVAILABLE'
        reason = f'secure image/render tier requires Python >= {version_text(MIN_PYTHON_SECURE)}; active interpreter is {version_text(python)}'
    elif not pillow:
        status = 'UNAVAILABLE'
        reason = f'Source-bound Pillow {PILLOW_VERSION} is not installed in this interpreter'
    elif not pillow_ok:
        status = 'INSECURE'
        reason = f'Pillow {pillow} is not the verified fixed upstream source; published advisories or unverified source provenance prevent untrusted image processing'
    else:
        status = 'AVAILABLE'
        reason = f'Python {version_text(python)} with source-bound Pillow {pillow}'
    return {
        'status': status, 'python': version_text(python), 'python_ok': python_ok,
        'pillow': pillow, 'pillow_ok': pillow_ok, 'min_python': version_text(MIN_PYTHON_SECURE),
        'min_pillow': PILLOW_VERSION, 'reason': reason, 'source_commit': PILLOW_COMMIT,
    }


def require_secure_image_stack(feature='image processing'):
    status = secure_image_status()
    if status['status'] != 'AVAILABLE':
        raise SecureDependencyError(f'{feature} requires the secure image tier: {status["reason"]}. '
                                    'Use the source-bound installer (see requirements-render.txt and docs/INSTALLATION.md); '
                                    'the core spec/QA tier remains available.')
    return status


def validate_requirements_text(text):
    """Exact manifest: no extra packages, fallback, source URL or marker drift."""
    declared = [line.strip() for line in str(text or '').splitlines()
                if line.strip() and not line.strip().startswith('#')]
    expected = [SECURE_PILLOW_REQUIREMENT, *BUILD_REQUIREMENTS]
    if declared == expected:
        return []
    return ['unsupported Pillow declaration or build lock: requirements-render.txt must declare the secure Pillow version and exact source/build pins']


def install(requirements):
    if python_version() < MIN_PYTHON_SECURE:
        raise SecureDependencyError('Source build requires Python >= 3.11')
    errors = validate_requirements_text(Path(requirements).read_text(encoding='utf-8'))
    if errors:
        raise SecureDependencyError('; '.join(errors))
    # Install only the declared hash-locked build tools, then build the public
    # source archive without build isolation or implicit dependency resolution.
    with tempfile.TemporaryDirectory(prefix='goujian-pillow-build-') as directory:
        lock = Path(directory) / 'build.txt'
        lock.write_text('\n'.join(f'{n}=={v} --hash=sha256:{h}' for n,v,h in BUILD_TOOLS)+'\n', encoding='utf-8')
        pip = [sys.executable, '-m', 'pip', '--isolated', 'install', '--disable-pip-version-check',
               '--no-input', '--no-deps', '--require-hashes', '--force-reinstall']
        subprocess.run(pip + ['--only-binary=:all:', '--index-url', 'https://pypi.org/simple',
                              '-r', str(lock)], check=True, timeout=900, shell=False)
        subprocess.run(pip + ['--no-index', '--no-cache-dir', '--no-build-isolation',
                              SECURE_PILLOW_REQUIREMENT], check=True, timeout=1800, shell=False)
    require_secure_image_stack('source installation')
    from PIL import Image, ImageMath
    minimum = -(2 ** 31)
    left = Image.new('I', (1, 1), minimum)
    right = Image.new('I', (1, 1), -1)
    quotient = ImageMath.lambda_eval(lambda operands: operands['a'] / operands['b'], a=left, b=right)
    remainder = ImageMath.lambda_eval(lambda operands: operands['a'] % operands['b'], a=left, b=right)
    if (quotient.getpixel((0, 0)), remainder.getpixel((0, 0))) != (minimum, 0):
        raise SecureDependencyError('Upstream integer boundary regression failed')
    print('PASS: exact upstream Pillow source, required native capabilities and boundary regression')


def main():
    parser = argparse.ArgumentParser(description='Install the exact source-bound Pillow tier')
    parser.add_argument('command', choices=['install'])
    parser.add_argument('requirements', type=Path)
    args = parser.parse_args()
    install(args.requirements)


if __name__ == '__main__':
    main()
