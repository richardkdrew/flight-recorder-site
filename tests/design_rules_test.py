"""The site's design rules (ADR 0005, which supersedes ADR 0004 only for scripts), run by make test.

All of the site's CSS is in src/styles/site.css, and its own Astro components hold no style element and no style
attribute: styling is in the one stylesheet. Only the two live components hold a script element, so the site ships
JavaScript of its own only on /live/ and /live/paid-for/.
The light theme sets links in the darker accent text colour: Starlight's own light theme sets them in the orange accent,
which is too light on white to read.
"""

import re
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STYLESHEET = Path("src/styles/site.css")
# The only .astro files that may hold a <script> (ADR 0005).
SCRIPTED = {Path("src/components/LiveQuestions.astro"), Path("src/components/LiveSpending.astro")}

STYLE_ELEMENT = re.compile(r"<style\b", re.IGNORECASE)
SCRIPT_ELEMENT = re.compile(r"<script\b", re.IGNORECASE)
STYLE_ATTRIBUTE = re.compile(r"(?<![\w:-])style\s*=", re.IGNORECASE)
COMMENT = re.compile(r"/\*.*?\*/", re.DOTALL)
# A style rule with no rule inside it: its selectors and its declarations.
RULE = re.compile(r"([^{}]*)\{([^{}]*)\}")
LIGHT_THEME = re.compile(r""":root\[data-theme=(['"]?)light\1\]""")
TEXT_ACCENT = "--sl-color-text-accent"
ACCENT_HIGH = "var(--sl-color-accent-high)"


def light_text_accent(css: str) -> str | None:
    """What `css` sets the light theme's accent text colour to, the last value winning; None when it does not set it."""
    value = None
    for selectors, declarations in RULE.findall(COMMENT.sub("", css)):
        if not any(LIGHT_THEME.fullmatch(selector.strip()) for selector in selectors.split(",")):
            continue
        for declaration in declarations.split(";"):
            name, _, set_to = declaration.partition(":")
            if name.strip() == TEXT_ACCENT:
                value = set_to.strip()
    return value


def problems(root: Path) -> list[str]:
    """What breaks the design rules under `root`: each CSS file in src/ other than the stylesheet, each .astro file in
    src/ that holds a style element or a style attribute, and each .astro file but the two live components that holds a
    script element."""
    src = root / "src"
    found = []
    for path in sorted(src.rglob("*")):
        relative = path.relative_to(root)
        if path.suffix in {".css", ".scss", ".sass", ".less"} and relative != STYLESHEET:
            found.append(f"{relative}: the site's CSS belongs in {STYLESHEET}")
        if path.suffix == ".astro":
            text = path.read_text(encoding="utf-8")
            rules = [(STYLE_ELEMENT, "a <style> element"), (STYLE_ATTRIBUTE, "a style attribute")]
            if relative not in SCRIPTED:
                rules.append((SCRIPT_ELEMENT, "a <script> element"))
            for pattern, what in rules:
                if pattern.search(text):
                    found.append(f"{relative}: holds {what}")
    return found


class TheSiteKeepsItsDesignRules(unittest.TestCase):
    def test_the_site_has_one_stylesheet_and_no_styles_or_scripts_in_its_components(self):
        self.assertTrue((ROOT / STYLESHEET).is_file(), f"{STYLESHEET} does not exist")
        self.assertEqual(problems(ROOT), [])

    def test_the_light_theme_sets_links_in_the_darker_accent_text_colour(self):
        css = (ROOT / STYLESHEET).read_text(encoding="utf-8")
        self.assertEqual(light_text_accent(css), ACCENT_HIGH, f"the light theme's {TEXT_ACCENT} in {STYLESHEET}")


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

    def test_a_script_element_in_another_component_fails(self):
        self.write("src/components/LiveAnswers.astro", "<p>x</p>\n<script>import './x.ts';</script>\n")
        self.assertEqual(problems(self.root), ["src/components/LiveAnswers.astro: holds a <script> element"])

    def test_the_two_live_components_may_hold_a_script_but_no_style(self):
        self.write("src/components/LiveQuestions.astro", "<p>x</p>\n<script>import '../live/page.ts';</script>\n")
        self.write("src/components/LiveSpending.astro", "<p>x</p>\n<script>import '../live/paid-for-page.ts';</script>\n")
        self.assertEqual(problems(self.root), [])
        self.write("src/components/LiveSpending.astro", "<p style=\"color: red\">x</p>\n<script>import './x.ts';</script>\n")
        self.assertEqual(problems(self.root), ["src/components/LiveSpending.astro: holds a style attribute"])

    def test_a_style_attribute_fails(self):
        self.write("src/components/Inline.astro", "<p style = \"color: red\">x</p>\n")
        self.assertEqual(problems(self.root), ["src/components/Inline.astro: holds a style attribute"])


class TheLightThemesAccentTextIsFound(unittest.TestCase):
    def test_the_value_is_read_from_the_light_themes_block(self):
        for selector in (":root[data-theme='light']", ':root[data-theme="light"]', ":root[data-theme=light]"):
            with self.subTest(selector=selector):
                css = f":root {{ {TEXT_ACCENT}: red; }}\n{selector} {{ color: red; {TEXT_ACCENT}: {ACCENT_HIGH}; }}\n"
                self.assertEqual(light_text_accent(css), ACCENT_HIGH)

    def test_the_last_value_wins_as_it_does_in_a_browser(self):
        css = f":root[data-theme='light'] {{ {TEXT_ACCENT}: {ACCENT_HIGH}; {TEXT_ACCENT}: var(--fr-accent) }}"
        self.assertEqual(light_text_accent(css), "var(--fr-accent)")

    def test_a_value_removed_commented_out_or_set_elsewhere_is_not_found(self):
        for css in (
            ":root[data-theme='light'] { color: red; }",
            f":root[data-theme='light'] {{ /* {TEXT_ACCENT}: {ACCENT_HIGH}; */ }}",
            f":root {{ {TEXT_ACCENT}: {ACCENT_HIGH}; }}",
            f":root[data-theme='light'] {{ --x{TEXT_ACCENT}: {ACCENT_HIGH}; }}",
        ):
            with self.subTest(css=css):
                self.assertIsNone(light_text_accent(css))


if __name__ == "__main__":
    unittest.main()
