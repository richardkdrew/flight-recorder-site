#!/usr/bin/env python3
"""Check every page `make build` wrote to dist/: it says its language, has a title, and every link to the site's own files
resolves; the front page and the not-found page exist; and no CSS file still holds a named breakpoint (@custom-media),
which no browser reads, so a media query naming one would never apply."""

import re
import sys
from html.parser import HTMLParser
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / "dist"


class Page(HTMLParser):
    """What the checks need from one page: its language, its title and its links to the site's own files."""

    def __init__(self) -> None:
        super().__init__()
        self.lang = ""
        self.title = ""
        self.links: list[str] = []
        self._in_title = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        if tag == "html":
            self.lang = values.get("lang") or ""
        self._in_title = tag == "title"
        for name in ("href", "src"):
            link = values.get(name) or ""
            if link and not link.startswith(("http://", "https://", "mailto:", "#", "data:")):
                self.links.append(link)

    def handle_endtag(self, tag: str) -> None:
        if tag == "title":
            self._in_title = False

    def handle_data(self, data: str) -> None:
        if self._in_title:
            self.title += data.strip()


def target(page: Path, link: str) -> Path:
    """The file a link on a page points at; a link to a folder points at its index page."""
    path = link.split("#")[0].split("?")[0]
    found = SITE / path.lstrip("/") if path.startswith("/") else page.parent / path
    return found / "index.html" if path.endswith("/") or found.is_dir() else found


def problems(page: Path) -> list[str]:
    """What is wrong with one page."""
    parsed = Page()
    parsed.feed(page.read_text(encoding="utf-8"))
    name = page.relative_to(SITE)
    found = []
    if not parsed.lang:
        found.append(f"{name}: <html> has no lang attribute")
    if not parsed.title:
        found.append(f"{name}: there is no <title>")
    found += [f"{name}: the link {link} points at nothing" for link in parsed.links if not target(page, link).is_file()]
    return found


# A @custom-media rule, or a media query that names a custom media query, such as `@media (--fr-phone)`.
UNRESOLVED_BREAKPOINT = re.compile(r"@custom-media\b|@media[^{;]*\(\s*--", re.IGNORECASE)


def css_problems(css_file: Path) -> list[str]:
    """What is wrong with one built CSS file: a named breakpoint the build did not write out as a plain media query."""
    css = re.sub(r"/\*.*?\*/", "", css_file.read_text(encoding="utf-8"), flags=re.DOTALL)
    if UNRESOLVED_BREAKPOINT.search(css):
        return [f"{css_file.relative_to(SITE)}: holds a named breakpoint (@custom-media) that browsers do not read"]
    return []


def main() -> int:
    if not SITE.is_dir():
        print("FAIL dist/ does not exist: run make build first", file=sys.stderr)
        return 1
    pages = sorted(SITE.rglob("*.html"))
    found = [problem for page in pages for problem in problems(page)]
    found += [problem for css_file in sorted(SITE.rglob("*.css")) for problem in css_problems(css_file)]
    if not (SITE / "index.html").is_file():
        found.append("dist/index.html is missing, so the site has no front page")
    if not (SITE / "404.html").is_file():
        found.append("dist/404.html is missing, so an unknown address has no page to show")
    for problem in found:
        print(f"FAIL {problem}", file=sys.stderr)
    if not found:
        print(f"PASS {len(pages)} pages checked")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
