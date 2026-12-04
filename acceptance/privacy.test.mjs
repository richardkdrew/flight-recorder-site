// AC9: no page the site serves holds a private path or an email address, or links to GitHub outside Flight Recorder.
// Every HTML file in dist/ (which acceptance/run builds first) is checked, and the pages the spec names must be there.
import assert from "node:assert/strict";
import { test } from "node:test";
import { pages, repository } from "./expected.mjs";
import { decode } from "./html.mjs";
import { builtPages } from "./visitor.mjs";

const privatePaths = ["/Users/", "/home/", "/private/"];
const email = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;

/** Every page in dist/, once the pages the spec names are known to be among them. */
function checkedPages() {
  const built = builtPages();
  const paths = new Set(built.map((page) => page.path));
  const missing = pages.filter((path) => !paths.has(path));
  assert.deepEqual(missing, [], "pages the spec names that dist/ does not hold, so they could not be checked");
  return built;
}

test("AC9 no page holds /Users/, /home/, /private/ or an email address", () => {
  const found = [];
  for (const { file, html } of checkedPages()) {
    for (const text of [html, decode(html)]) {
      for (const path of privatePaths) if (text.includes(path)) found.push(`${file} holds ${path}`);
      const match = email.exec(text);
      if (match) found.push(`${file} holds an email address: ${match[0]}`);
    }
  }
  assert.deepEqual([...new Set(found)], []);
});

test("AC9 every link to github.com is Flight Recorder's repository or an address inside it", () => {
  const found = [];
  for (const { file, page } of checkedPages()) {
    for (const { href, url } of page.hrefs()) {
      if (!url || !/^(www\.)?github\.com$/i.test(url.hostname)) continue;
      if (href !== repository && !href.startsWith(`${repository}/`)) found.push(`${file} links to ${href}`);
    }
  }
  assert.deepEqual(found, []);
});
