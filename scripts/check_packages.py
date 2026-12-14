#!/usr/bin/env python3
"""Check a package.json: only the agreed packages, each in its own section and at an exact version (such as 6.0.0, never
^6.0.0, ~6.0.0, >=6, * or latest).

dependencies may hold astro, @astrojs/starlight, @anthropic-ai/sdk and zod at exact versions, and @flight/core only at
its release's URL, https://github.com/richardkdrew/flight-recorder/releases/download/v<version>/flight-core-<version>.tgz,
with the two versions the same; devDependencies may hold wrangler and typescript at exact versions
(docs/specs/live-questions.md). package-lock.json holds each package's integrity, which npm ci checks.

Usage: python3 scripts/check_packages.py <package.json>
Exits 0 when the file passes, 1 naming each package that does not, and 2 when the file cannot be read.
"""

import json
import re
import sys
from pathlib import Path

# The packages each section allows; the value says how its version must be written.
EXACT_VERSION = "an exact version"
RELEASE_URL = "its release URL"
ALLOWED = {
    "dependencies": {
        "astro": EXACT_VERSION,
        "@astrojs/starlight": EXACT_VERSION,
        "@anthropic-ai/sdk": EXACT_VERSION,
        "zod": EXACT_VERSION,
        "@flight/core": RELEASE_URL,
    },
    "devDependencies": {"wrangler": EXACT_VERSION, "typescript": EXACT_VERSION},
}

SEMVER = (
    r"(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)"
    r"(-[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?(\+[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?"
)
# An exact semantic version: major.minor.patch, with an optional pre-release and build, and nothing else.
EXACT = re.compile(f"^{SEMVER}$")
# Flight Recorder's core, from one of its releases: the tag's version and the file's must be the same.
CORE_RELEASE = re.compile(
    r"^https://github\.com/richardkdrew/flight-recorder/releases/download/"
    r"v(?P<tag>[0-9A-Za-z.+-]+)/flight-core-(?P<file>[0-9A-Za-z.+-]+)\.tgz$"
)


def release_version(url: str) -> str | None:
    """The version a release URL of the core names, or None when it is not one, or names two versions."""
    match = CORE_RELEASE.match(url)
    if not match or match["tag"] != match["file"] or not EXACT.match(match["tag"]):
        return None
    return match["tag"]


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
                continue
            if allowed[name] == RELEASE_URL:
                if not isinstance(version, str) or release_version(version) is None:
                    found.append(
                        f"{name} in {section} is {json.dumps(version)}, not its release URL "
                        "https://github.com/richardkdrew/flight-recorder/releases/download/v<version>/flight-core-<version>.tgz"
                    )
            elif not isinstance(version, str) or not EXACT.match(version):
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
