"""Unit tests of scripts/check_packages.py and scripts/check_site.py, run by make test."""

import contextlib
import importlib.util
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent.parent / "scripts"


def load(name: str):
    spec = importlib.util.spec_from_file_location(name, SCRIPTS / f"{name}.py")
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


check_packages = load("check_packages")
check_site = load("check_site")

CORE_URL = "https://github.com/richardkdrew/flight-recorder/releases/download/v0.8.0/flight-core-0.8.0.tgz"

ALLOWED = {
    "name": "site",
    "dependencies": {
        "astro": "7.4.14",
        "@astrojs/starlight": "0.43.2",
        "@anthropic-ai/sdk": "1.12.0",
        "zod": "4.6.7",
        "@flight/core": CORE_URL,
    },
    "devDependencies": {"wrangler": "4.162.0", "typescript": "7.0.2"},
}


def quiet(run):
    """Call `run` with the scripts' PASS and FAIL lines kept off the test output; return what it returned."""
    with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
        return run()


def with_change(section: str, name: str, version: object) -> dict:
    manifest = json.loads(json.dumps(ALLOWED))
    manifest.setdefault(section, {})[name] = version
    return manifest


class CheckPackagesTest(unittest.TestCase):
    def test_allowed_packages_at_exact_versions_pass(self) -> None:
        self.assertEqual(check_packages.problems(ALLOWED), [])

    def test_exact_versions_with_a_pre_release_or_build_pass(self) -> None:
        self.assertEqual(check_packages.problems(with_change("dependencies", "astro", "7.5.0-beta.1")), [])
        self.assertEqual(check_packages.problems(with_change("dependencies", "astro", "7.5.0+build.2")), [])

    def test_ranges_and_tags_are_refused_naming_the_package(self) -> None:
        for version in ["^7.4.14", "~7.4.14", ">=7", "*", "latest", "7.4", "7.x", "", "v7.4.14", "7.4.14 || 8", "npm:astro@7.4.14", 7]:
            with self.subTest(version=version):
                found = check_packages.problems(with_change("dependencies", "astro", version))
                self.assertEqual(len(found), 1)
                self.assertIn("astro", found[0])

    def test_a_package_outside_the_list_is_refused(self) -> None:
        found = check_packages.problems(with_change("dependencies", "left-pad", "1.3.0"))
        self.assertEqual(len(found), 1)
        self.assertIn("left-pad", found[0])

    def test_an_allowed_package_in_the_wrong_section_is_refused(self) -> None:
        manifest = json.loads(json.dumps(ALLOWED))
        manifest["dependencies"]["wrangler"] = manifest["devDependencies"].pop("wrangler")
        found = check_packages.problems(manifest)
        self.assertEqual(len(found), 1)
        self.assertIn("wrangler", found[0])

    def test_main_exits_1_on_a_bad_file_and_0_on_a_good_one(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            good = Path(folder) / "good.json"
            bad = Path(folder) / "bad.json"
            good.write_text(json.dumps(ALLOWED))
            bad.write_text(json.dumps(with_change("devDependencies", "eslint", "9.39.1")))
            self.assertEqual(quiet(lambda: check_packages.main(["check_packages.py", str(good)])), 0)
            self.assertEqual(quiet(lambda: check_packages.main(["check_packages.py", str(bad)])), 1)
            self.assertEqual(quiet(lambda: check_packages.main(["check_packages.py", str(Path(folder) / "missing.json")])), 2)

    def test_the_first_packages_alone_still_pass(self) -> None:
        manifest = {"dependencies": {"astro": "7.4.14", "@astrojs/starlight": "0.43.2"}, "devDependencies": {"wrangler": "4.162.0"}}
        self.assertEqual(check_packages.problems(manifest), [])

    def test_the_live_packages_need_exact_versions(self) -> None:
        for section, name in [("dependencies", "@anthropic-ai/sdk"), ("dependencies", "zod"), ("devDependencies", "typescript")]:
            with self.subTest(name=name):
                found = check_packages.problems(with_change(section, name, "^1.0.0"))
                self.assertEqual(len(found), 1)
                self.assertIn(name, found[0])

    def test_the_core_is_allowed_only_at_its_release_url_with_matching_versions(self) -> None:
        base = "https://github.com/richardkdrew/flight-recorder/releases/download"
        self.assertEqual(check_packages.problems(with_change("dependencies", "@flight/core", f"{base}/v0.8.1/flight-core-0.8.1.tgz")), [])
        for version in [
            "0.7.0",
            f"{base}/v0.7.0/flight-core-0.8.0.tgz",
            f"{base}/v0.7/flight-core-0.7.tgz",
            "https://github.com/someone-else/flight-recorder/releases/download/v0.7.0/flight-core-0.7.0.tgz",
            f"{base}/v0.7.0/flight-core-0.7.0.tgz?x=1",
            "github:richardkdrew/flight-recorder",
            7,
        ]:
            with self.subTest(version=version):
                found = check_packages.problems(with_change("dependencies", "@flight/core", version))
                self.assertEqual(len(found), 1)
                self.assertIn("@flight/core", found[0])

    def test_the_core_in_dev_dependencies_is_refused(self) -> None:
        manifest = json.loads(json.dumps(ALLOWED))
        manifest["devDependencies"]["@flight/core"] = manifest["dependencies"].pop("@flight/core")
        found = check_packages.problems(manifest)
        self.assertTrue(found)
        self.assertTrue(all("@flight/core" in line for line in found))

    def test_the_repository_package_json_passes(self) -> None:
        self.assertEqual(quiet(lambda: check_packages.main(["check_packages.py", str(SCRIPTS.parent / "package.json")])), 0)


class CheckSiteTest(unittest.TestCase):
    def setUp(self) -> None:
        self.folder = tempfile.TemporaryDirectory()
        self.addCleanup(self.folder.cleanup)
        self.dist = Path(self.folder.name)
        self.original = check_site.SITE
        check_site.SITE = self.dist
        self.addCleanup(setattr, check_site, "SITE", self.original)

    def page(self, path: str, body: str, lang: str = "en", title: str = "A page") -> Path:
        file = self.dist / path
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(f'<!doctype html><html lang="{lang}"><head><title>{title}</title></head><body>{body}</body></html>')
        return file

    def test_a_page_with_language_title_and_good_links_passes(self) -> None:
        self.page("timeline/index.html", "")
        page = self.page("index.html", '<a href="/timeline/#abc">t</a><a href="https://github.com/x">x</a>')
        self.assertEqual(check_site.problems(page), [])

    def test_missing_language_title_and_broken_links_are_reported(self) -> None:
        page = self.page("index.html", '<a href="/nowhere/">n</a>', lang="", title="")
        found = check_site.problems(page)
        self.assertEqual(len(found), 3)
        self.assertTrue(any("/nowhere/" in problem for problem in found))

    def test_main_needs_the_front_page_and_the_not_found_page(self) -> None:
        self.page("other.html", "")
        self.assertEqual(quiet(lambda: check_site.main()), 1)
        self.page("index.html", "")
        self.page("404.html", "")
        self.assertEqual(quiet(lambda: check_site.main()), 0)


if __name__ == "__main__":
    sys.exit(unittest.main())
