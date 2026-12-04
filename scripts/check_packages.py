#!/usr/bin/env python3
"""Check a package.json: only astro and @astrojs/starlight in dependencies, only wrangler in devDependencies, each at an
exact version (such as 6.0.0, never ^6.0.0, ~6.0.0, >=6, * or latest).

Usage: python3 scripts/check_packages.py <package.json>
Exits 0 when the file passes, 1 naming each package that does not, and 2 when the file cannot be read.
"""

import json
import re
import sys
from pathlib import Path

ALLOWED = {
    "dependencies": {"astro", "@astrojs/starlight"},
    "devDependencies": {"wrangler"},
}

# An exact semantic version: major.minor.patch, with an optional pre-release and build, and nothing else.
EXACT = re.compile(
    r"^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)"
    r"(-[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?(\+[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?$"
)


def problems(manifest: object) -> list[str]:
    """What is wrong with a parsed package.json, one line per package."""
    if not isinstance(manifest, dict):
        return ["package.json is not a JSON object"]
    found = []
    for section, allowed in ALLOWED.items():
        packages = manifest.get(section, {})
        if not isinstance(packages, dict):
            found.append(f"{section} is not an object")
            continue
        for name, version in packages.items():
            if name not in allowed:
                found.append(f"{name} is in {section}, which allows only {', '.join(sorted(allowed))}")
            if not isinstance(version, str) or not EXACT.match(version):
                found.append(f"{name} in {section} is {json.dumps(version)}, not an exact version such as 1.2.3")
    return found


def main(argv: list[str]) -> int:
    if len(argv) != 2:
        print("usage: python3 scripts/check_packages.py <package.json>", file=sys.stderr)
        return 2
    path = Path(argv[1])
    try:
        manifest = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError) as error:
        print(f"FAIL {path} could not be read as JSON: {error}", file=sys.stderr)
        return 2
    found = problems(manifest)
    for problem in found:
        print(f"FAIL {problem}", file=sys.stderr)
    if found:
        return 1
    print(f"PASS {path}: only allowed packages, each at an exact version")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
