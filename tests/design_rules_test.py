"""The site's design rules (ADR 0004), run by make test.

All of the site's CSS is in src/styles/site.css, and its own Astro components hold no style element, no style
attribute and no script element: styling is in the one stylesheet, and the site ships no JavaScript of its own.
Every breakpoint in the stylesheet is a token too: a media or container query names a custom media query (@custom-media)
declared with the other tokens, rather than setting a number of its own, since a custom property cannot stand in one.
"""

import re
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STYLESHEET = Path("src/styles/site.css")

STYLE_ELEMENT = re.compile(r"<style\b", re.IGNORECASE)
SCRIPT_ELEMENT = re.compile(r"<script\b", re.IGNORECASE)
STYLE_ATTRIBUTE = re.compile(r"(?<![\w:-])style\s*=", re.IGNORECASE)
COMMENT = re.compile(r"/\*.*?\*/", re.DOTALL)
# A media or container query and its condition, up to the block it opens: `@media (max-width: 40rem)`.
QUERY = re.compile(r"@(?:media|container)\b[^{;]*", re.IGNORECASE)
# A number standing on its own in a condition, such as 40rem, 600px, 2dppx or 16/9; not a digit in a name (--fr-phone2).
NUMBER = re.compile(r"(?<![\w-])[+-]?(?:\d*\.)?\d")


def raw_breakpoints(css: str) -> list[str]:
    """Each media or container query in `css` that sets a number of its own rather than naming a custom media query."""
    queries = (" ".join(match.group().split()) for match in QUERY.finditer(COMMENT.sub("", css)))
    return [query for query in queries if NUMBER.search(query)]


def problems(root: Path) -> list[str]:
    """What breaks the design rules under `root`: each CSS file in src/ other than the stylesheet, and each .astro file
    in src/ that holds a style element, a script element or a style attribute, and each media or container query in the
    stylesheet that sets its own breakpoint."""
    src = root / "src"
    found = []
    for path in sorted(src.rglob("*")):
        relative = path.relative_to(root)
        if path.suffix in {".css", ".scss", ".sass", ".less"} and relative != STYLESHEET:
            found.append(f"{relative}: the site's CSS belongs in {STYLESHEET}")
        if path.suffix == ".astro":
            text = path.read_text(encoding="utf-8")
            for pattern, what in (
                (STYLE_ELEMENT, "a <style> element"),
                (SCRIPT_ELEMENT, "a <script> element"),
                (STYLE_ATTRIBUTE, "a style attribute"),
            ):
                if pattern.search(text):
                    found.append(f"{relative}: holds {what}")
    if (root / STYLESHEET).is_file():
        for query in raw_breakpoints((root / STYLESHEET).read_text(encoding="utf-8")):
            found.append(f"{STYLESHEET}: `{query}` sets its own breakpoint; name one with @custom-media beside the tokens")
    return found


class TheSiteKeepsItsDesignRules(unittest.TestCase):
    def test_the_site_has_one_stylesheet_and_no_styles_or_scripts_in_its_components_or_raw_breakpoints(self):
        self.assertTrue((ROOT / STYLESHEET).is_file(), f"{STYLESHEET} does not exist")
        self.assertEqual(problems(ROOT), [])


class TheCheckFindsWhatBreaksThem(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.root = Path(self.folder.name)
        (self.root / "src/styles").mkdir(parents=True)
        (self.root / "src/components").mkdir()
        (self.root / STYLESHEET).write_text(":root { --fr-accent: #e8590c; }\n")
        (self.root / "src/components/Fine.astro").write_text('---\n---\n<p class="fr-lede" data-style="x">{text}</p>\n')

    def tearDown(self):
        self.folder.cleanup()

    def write(self, name: str, text: str) -> None:
        (self.root / name).parent.mkdir(parents=True, exist_ok=True)
        (self.root / name).write_text(text)

    def test_the_stylesheet_and_a_component_without_styles_or_scripts_pass(self):
        self.assertEqual(problems(self.root), [])

    def test_another_css_file_in_src_fails(self):
        self.write("src/components/extra.css", "p { color: red; }\n")
        self.write("src/styles/theme.scss", "p { color: red; }\n")
        self.assertEqual(
            problems(self.root),
            [
                "src/components/extra.css: the site's CSS belongs in src/styles/site.css",
                "src/styles/theme.scss: the site's CSS belongs in src/styles/site.css",
            ],
        )

    def test_a_style_element_fails(self):
        self.write("src/components/Styled.astro", "<p>x</p>\n<STYLE is:global>p { color: red; }</style>\n")
        self.assertEqual(problems(self.root), ["src/components/Styled.astro: holds a <style> element"])

    def test_a_script_element_fails(self):
        self.write("src/pages/page.astro", '<p>x</p>\n<script src="./x.ts"></script>\n')
        self.assertEqual(problems(self.root), ["src/pages/page.astro: holds a <script> element"])

    def test_a_style_attribute_fails(self):
        self.write("src/components/Inline.astro", "<p style = \"color: red\">x</p>\n")
        self.assertEqual(problems(self.root), ["src/components/Inline.astro: holds a style attribute"])

    def test_queries_that_name_a_breakpoint_or_set_no_number_pass(self):
        self.write(
            str(STYLESHEET),
            "@custom-media --fr-phone (max-width: 40rem);\n"
            "@media (--fr-phone) { p { margin: 0; } }\n"
            "@media (--fr-phone2) and (prefers-reduced-motion: reduce) { p { margin: 0; } }\n"
            "@container card2 (--fr-phone) { p { margin: 0; } }\n"
            "/* @media (max-width: 40rem) in a comment */\n"
            "@media print { p { margin: 0; } }\n",
        )
        self.assertEqual(problems(self.root), [])

    def test_a_query_with_its_own_breakpoint_fails(self):
        self.write(
            str(STYLESHEET),
            "@media (max-width: 40rem) { p { margin: 0; } }\n"
            "@MEDIA screen and (width >= 600px) { p { margin: 0; } }\n"
            "@container\n  (min-width: .5em) { p { margin: 0; } }\n"
            "@media (min-resolution: 2dppx) { p { margin: 0; } }\n"
            "@media (min-aspect-ratio: 16/9) { p { margin: 0; } }\n",
        )
        self.assertEqual(
            problems(self.root),
            [
                f"{STYLESHEET}: `{query}` sets its own breakpoint; name one with @custom-media beside the tokens"
                for query in (
                    "@media (max-width: 40rem)",
                    "@MEDIA screen and (width >= 600px)",
                    "@container (min-width: .5em)",
                    "@media (min-resolution: 2dppx)",
                    "@media (min-aspect-ratio: 16/9)",
                )
            ],
        )


if __name__ == "__main__":
    unittest.main()
