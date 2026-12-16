"""The site's design rules (ADR 0008, which supersedes ADR 0005, which superseded ADR 0004 only for scripts), run by
make test.

All of the site's CSS is in src/styles/site.css, and its own Astro components hold no style element and no style
attribute: styling is in the one stylesheet. Only the three live components hold a script element, so the site ships
JavaScript of its own only on /live/, /live/retro/ and /live/paid-for/.
The light theme sets links in the darker accent text colour: Starlight's own light theme sets them in the orange accent,
which is too light on white to read.
The look (docs/specs/front-door-and-map.md): outside its :root blocks, the stylesheet sets every font-size from the type
scale (--fr-text-…) and every margin, padding and gap from the spacing scale (--fr-space-…), 0 or auto; and the
rules of the diagrams, the front page's group cards, the place line, the terms, the figures' captions and the menu's
current page use no orange, since on the site orange is for actions.
The diagrams' small labels sit on plates drawn behind them (docs/specs/start-here.md), filled with the page's colour so
they break the lines under a label without showing as a box.
"""

import re
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STYLESHEET = Path("src/styles/site.css")
# The only .astro files that may hold a <script> (ADR 0008, which supersedes ADR 0005).
SCRIPTED = {
    Path("src/components/LiveQuestions.astro"),
    Path("src/components/LiveRetro.astro"),
    Path("src/components/LiveSpending.astro"),
}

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


ROOT_BLOCK = re.compile(r""":root(\[data-theme=(['"]?)\w+\2\])?""")
FONT_SIZE_TOKEN = re.compile(r"var\(--fr-text-[a-z0-9-]+\)")
SPACE_TOKEN = re.compile(r"var\(--fr-space-[a-z0-9-]+\)")
# margin, padding and gap, and their -block, -inline and side forms, and row-gap and column-gap.
SPACING = re.compile(r"(margin|padding)(-(block|inline)(-(start|end))?|-(top|right|bottom|left))?|(row-|column-)?gap")
# Classes of the diagrams (the full one and the front page's overview), of the front page's group cards, of the place
# line above each title, of the terms and of the figures' captions, and the menu's current page (Starlight marks it with
# aria-current).
NO_ORANGE_CLASS = re.compile(r"\.(fr-arch|fr-overview|fr-menu-card|fr-place|fr-terms|fr-tile-caption)[\w-]*|\[aria-current")
# The diagrams' label plates, and the page's colour they are filled with.
PLATE_CLASS = re.compile(r"\.fr-arch-plate(?![\w-])")
PAGE_COLOUR = "var(--sl-color-bg)"
ORANGE = re.compile(r"--(fr-accent|sl-color-accent|sl-color-text-accent|fr-kind-friction)\b")


def css_rules(css: str) -> list[tuple[str, list[tuple[str, str]]]]:
    """Every style rule in `css` with no rule nested inside it, inside an at-rule or not, as its selector text and its
    declarations (each a property and its value), comments removed."""
    text = COMMENT.sub("", css)
    found = []
    opened: list[dict] = []
    selector_from = 0
    for i, char in enumerate(text):
        if char == "{":
            if opened:
                opened[-1]["nested"] = True
            opened.append({"selector": text[selector_from:i].strip(), "from": i + 1, "nested": False})
            selector_from = i + 1
        elif char == "}":
            rule = opened.pop() if opened else None
            if rule and not rule["nested"]:
                declarations = []
                for declaration in text[rule["from"] : i].split(";"):
                    name, colon, value = declaration.partition(":")
                    if colon:
                        declarations.append((name.strip().lower(), " ".join(value.split())))
                found.append((rule["selector"], declarations))
            selector_from = i + 1
        elif char == ";" and not opened:
            selector_from = i + 1
    return found


def is_root_block(selector: str) -> bool:
    """Whether a rule's selectors are all :root blocks, where the tokens are declared."""
    return all(ROOT_BLOCK.fullmatch(part.strip()) for part in selector.split(","))


def type_scale_problems(css: str) -> list[str]:
    """Each font-size outside the :root blocks that is not a --fr-text-… token or inherit."""
    return [
        f"{selector}: font-size: {value} is not a --fr-text-… token or inherit"
        for selector, declarations in css_rules(css)
        if not is_root_block(selector)
        for name, value in declarations
        if name == "font-size" and not (FONT_SIZE_TOKEN.fullmatch(value) or value == "inherit")
    ]


def spacing_scale_problems(css: str) -> list[str]:
    """Each margin, padding or gap outside the :root blocks whose value is not made of --fr-space-… tokens, 0 or auto."""
    found = []
    for selector, declarations in css_rules(css):
        if is_root_block(selector):
            continue
        for name, value in declarations:
            if not SPACING.fullmatch(name):
                continue
            parts = re.findall(r"var\([^)]*\)|\S+", value)
            if not parts or not all(SPACE_TOKEN.fullmatch(part) or part in {"0", "auto"} for part in parts):
                found.append(f"{selector}: {name}: {value} is not made of --fr-space-… tokens, 0 or auto")
    return found


def orange_problems(css: str) -> list[str]:
    """Each declaration that uses an orange in a rule whose selector names the diagram's, the group cards' or the place
    line's classes, or the menu's current page."""
    return [
        f"{selector}: {name}: {value} uses orange, which is for actions only"
        for selector, declarations in css_rules(css)
        if NO_ORANGE_CLASS.search(selector)
        for name, value in declarations
        if ORANGE.search(f"{name}: {value}")
    ]


def plate_problems(css: str) -> list[str]:
    """Why the diagrams' label plates are not filled with the page's colour: no rule fills `.fr-arch-plate` with it, or
    a rule naming it sets its fill to anything else, or gives it a stroke."""
    found = []
    filled = False
    for selector, declarations in css_rules(css):
        if not PLATE_CLASS.search(selector):
            continue
        for name, value in declarations:
            if name == "fill":
                if value == PAGE_COLOUR:
                    filled = True
                else:
                    found.append(f"{selector}: fill: {value} is not the page's colour, {PAGE_COLOUR}")
            elif name.startswith("stroke") or name in {"opacity", "fill-opacity"}:
                found.append(f"{selector}: {name}: {value} would show the plate; it only hides what is under its label")
    if not filled:
        found.append(f"no rule fills .fr-arch-plate with the page's colour, {PAGE_COLOUR}")
    return found


def problems(root: Path) -> list[str]:
    """What breaks the design rules under `root`: each CSS file in src/ other than the stylesheet, each .astro file in
    src/ that holds a style element or a style attribute, and each .astro file but the three live components that holds
    a script element."""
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

    def test_every_font_size_is_on_the_type_scale(self):
        self.assertEqual(type_scale_problems((ROOT / STYLESHEET).read_text(encoding="utf-8")), [])

    def test_every_margin_padding_and_gap_is_on_the_spacing_scale(self):
        self.assertEqual(spacing_scale_problems((ROOT / STYLESHEET).read_text(encoding="utf-8")), [])

    def test_the_diagrams_the_group_cards_the_place_line_the_terms_and_the_current_page_use_no_orange(self):
        self.assertEqual(orange_problems((ROOT / STYLESHEET).read_text(encoding="utf-8")), [])

    def test_the_diagrams_label_plates_are_filled_with_the_pages_colour(self):
        self.assertEqual(plate_problems((ROOT / STYLESHEET).read_text(encoding="utf-8")), [])


class TheLookIsChecked(unittest.TestCase):
    def test_font_sizes_from_the_scale_or_inherited_pass_and_any_other_fails(self):
        css = (
            ":root { --fr-text-sm: 0.875rem; font-size: 1rem; }\n"
            ":root[data-theme='light'] { font-size: 2px; }\n"
            ".a { font-size: var(--fr-text-sm); }\n.b { font: inherit; font-size: inherit; }\n"
            ".c { font-size: var(--sl-text-sm); }\n@media (max-width: 40rem) { .d { font-size: 0; } }\n"
            "/* .e { font-size: 3px; } */"
        )
        self.assertEqual(
            type_scale_problems(css),
            [
                ".c: font-size: var(--sl-text-sm) is not a --fr-text-… token or inherit",
                ".d: font-size: 0 is not a --fr-text-… token or inherit",
            ],
        )

    def test_spacing_from_the_scale_zero_or_auto_passes_and_any_other_fails(self):
        css = (
            ":root { --fr-space-md: 1rem; margin: 3px; }\n"
            ".a { margin: 0 auto; padding: var(--fr-space-md) var(--fr-space-xs); gap: var(--fr-space-xs) 0; }\n"
            ".b { padding-inline-start: var(--fr-space-sm); column-gap: var(--fr-space-2xs); margin-top: 0; }\n"
            ".c { padding: 0 var(--fr-space-xs) 0 var(--fr-chip-start); }\n"
            ".d { margin-block-end: 1rem; row-gap: calc(var(--fr-space-xs) * 2); }\n"
            ".e { margin-left: -1px; inset: 0; border-inline-start: 1px solid red; }\n"
        )
        self.assertEqual(
            spacing_scale_problems(css),
            [
                ".c: padding: 0 var(--fr-space-xs) 0 var(--fr-chip-start) is not made of --fr-space-… tokens, 0 or auto",
                ".d: margin-block-end: 1rem is not made of --fr-space-… tokens, 0 or auto",
                ".d: row-gap: calc(var(--fr-space-xs) * 2) is not made of --fr-space-… tokens, 0 or auto",
                ".e: margin-left: -1px is not made of --fr-space-… tokens, 0 or auto",
            ],
        )

    def test_orange_in_the_diagram_the_group_cards_the_place_line_or_the_current_page_fails_and_elsewhere_passes(self):
        css = (
            ".sl-link-button.primary { background: var(--fr-accent); }\n"
            ".fr-arch-card { fill: var(--sl-color-bg-nav); stroke: var(--sl-color-gray-5); }\n"
            ".fr-arch-line { stroke: var(--fr-accent); }\n"
            "a.fr-arch-part:hover .fr-arch-card { stroke: var(--sl-color-text-accent); }\n"
            ".sl-markdown-content .fr-menu-card-pages a { color: var(--sl-color-accent-high); }\n"
            ".fr-menu-card { border-top: 3px solid var(--fr-kind-friction); }\n"
            ".fr-place { color: var(--sl-color-text-accent); }\n"
            ".fr-place-count { color: var(--sl-color-gray-3); }\n"
            ".sidebar-content a[aria-current='page'] { background-color: var(--sl-color-text-accent); }\n"
            ".sidebar-content a[aria-current='page'] { background-color: var(--fr-current-bg); }\n"
            ".fr-trace rect { fill: var(--fr-kind-friction); }\n"
            ".sl-markdown-content .fr-overview figcaption a:hover { color: var(--sl-color-text-accent); }\n"
            ".sl-markdown-content .fr-terms dt { color: var(--fr-accent); }\n"
            ".fr-tile-label { color: var(--sl-color-accent-high); }\n"
            ".fr-tiles .fr-tile-caption { color: var(--sl-color-text-accent); }\n"
            ".fr-arch-mark { fill: var(--fr-kind-friction); }\n"
        )
        self.assertEqual(
            orange_problems(css),
            [
                ".fr-arch-line: stroke: var(--fr-accent) uses orange, which is for actions only",
                "a.fr-arch-part:hover .fr-arch-card: stroke: var(--sl-color-text-accent) uses orange, which is for actions only",
                ".sl-markdown-content .fr-menu-card-pages a: color: var(--sl-color-accent-high) uses orange, which is for actions only",
                ".fr-menu-card: border-top: 3px solid var(--fr-kind-friction) uses orange, which is for actions only",
                ".fr-place: color: var(--sl-color-text-accent) uses orange, which is for actions only",
                ".sidebar-content a[aria-current='page']: background-color: var(--sl-color-text-accent) uses orange, which is for actions only",
                ".sl-markdown-content .fr-overview figcaption a:hover: color: var(--sl-color-text-accent) uses orange, which is for actions only",
                ".sl-markdown-content .fr-terms dt: color: var(--fr-accent) uses orange, which is for actions only",
                ".fr-tiles .fr-tile-caption: color: var(--sl-color-text-accent) uses orange, which is for actions only",
                ".fr-arch-mark: fill: var(--fr-kind-friction) uses orange, which is for actions only",
            ],
        )

    def test_a_plate_filled_with_the_pages_colour_passes_and_any_other_fill_or_a_stroke_fails(self):
        self.assertEqual(plate_problems(".fr-arch-plate { fill: var(--sl-color-bg); }"), [])
        self.assertEqual(plate_problems(".fr-arch-frame-box, .fr-arch-plate { fill: var(--sl-color-bg); }"), [])
        self.assertEqual(
            plate_problems(".fr-arch-plate { fill: var(--sl-color-bg); }\n.fr-arch .fr-arch-plate { fill: var(--sl-color-gray-6); }"),
            [".fr-arch .fr-arch-plate: fill: var(--sl-color-gray-6) is not the page's colour, var(--sl-color-bg)"],
        )
        self.assertEqual(
            plate_problems(".fr-arch-plate { fill: var(--sl-color-bg); stroke: var(--sl-color-gray-5); }"),
            [".fr-arch-plate: stroke: var(--sl-color-gray-5) would show the plate; it only hides what is under its label"],
        )

    def test_no_plate_rule_or_one_for_another_class_fails(self):
        missing = "no rule fills .fr-arch-plate with the page's colour, var(--sl-color-bg)"
        for css in (
            ".fr-arch-card { fill: var(--sl-color-bg); }",
            ".fr-arch-plates { fill: var(--sl-color-bg); }",
            "/* .fr-arch-plate { fill: var(--sl-color-bg); } */",
            ".fr-arch-plate { fill: none; }",
        ):
            with self.subTest(css=css):
                self.assertIn(missing, plate_problems(css))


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

    def test_the_three_live_components_may_hold_a_script_but_no_style(self):
        self.write("src/components/LiveQuestions.astro", "<p>x</p>\n<script>import '../live/page.ts';</script>\n")
        self.write("src/components/LiveRetro.astro", "<p>x</p>\n<script>import '../live/retro-page.ts';</script>\n")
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
