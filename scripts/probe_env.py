#!/usr/bin/env python3
"""Static interpreter probes used by Doctor and Bootstrap.

Modes:
  python-version   print MAJOR.MINOR.PATCH of the running interpreter
  pillow-version   print the verified source-bound Pillow version
  venv-prefix      print JSON with sys.prefix and sys.base_prefix
"""
import json, sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:sys.path.insert(0,str(ROOT))
from core.qa import secure_deps

MODES=('python-version','pillow-version','venv-prefix')

def main(argv=None):
    args=list(sys.argv[1:] if argv is None else argv)
    if len(args)!=1 or args[0] not in MODES:
        print('usage: probe_env.py {python-version|pillow-version|venv-prefix}',file=sys.stderr)
        return 2
    mode=args[0]
    if mode=='python-version':
        print('.'.join(str(part) for part in sys.version_info[:3]))
        return 0
    if mode=='pillow-version':
        version, error=secure_deps.pillow_version()
        if version and secure_deps.pillow_is_secure(version, error is None):
            print(version)
            return 0
        print(error or 'Pillow is not installed or not source-bound',file=sys.stderr)
        return 1
    print(json.dumps({'prefix':sys.prefix,'base':sys.base_prefix}))
    return 0

if __name__=='__main__':raise SystemExit(main())
