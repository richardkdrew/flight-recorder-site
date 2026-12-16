// Unit tests of src/place.ts, a page's place in the menu, and of src/menu.mjs's sidebar, run by Node's own test runner
// (make test).
import assert from "node:assert/strict";
import { test } from "node:test";
import { menu, sidebar } from "../src/menu.mjs";
import { placeOf, type SidebarEntry } from "../src/place.ts";

const link = (label: string, isCurrent = false): SidebarEntry => ({ type: "link", label, isCurrent });
const group = (label: string, entries: SidebarEntry[]): SidebarEntry => ({ type: "group", label, entries });

/** A sidebar shaped like the site's: two top groups, each with pages and a subgroup, the current page marked. */
const shaped = (current: string): SidebarEntry[] => {
  const page = (label: string) => link(label, label === current);
  return [
    group("The Orc Factory", [page("Architecture"), group("How it works", [page("Stages"), page("Vendors")]), page("Terms")]),
    group("Flight Recorder", [page("Ask"), page("Answers"), group("What it found", [page("Story")]), page("Cost")]),
  ];
};

test("placeOf counts a page among all its top group's pages, subgroups included, in sidebar order", () => {
  assert.deepEqual(placeOf(shaped("Architecture")), { group: "The Orc Factory", place: 1, count: 4 });
  assert.deepEqual(placeOf(shaped("Vendors")), { group: "The Orc Factory", place: 3, count: 4 });
  assert.deepEqual(placeOf(shaped("Terms")), { group: "The Orc Factory", place: 4, count: 4 });
  assert.deepEqual(placeOf(shaped("Story")), { group: "Flight Recorder", place: 3, count: 4 });
  assert.deepEqual(placeOf(shaped("Cost")), { group: "Flight Recorder", place: 4, count: 4 });
});

test("placeOf names the top group, not the subgroup, for a page inside a subgroup", () => {
  assert.equal(placeOf(shaped("Stages"))?.group, "The Orc Factory");
});

test("placeOf finds no place for a page in no group, or a link at the top level", () => {
  assert.equal(placeOf(shaped("The front page")), undefined);
  assert.equal(placeOf([link("Loose", true)]), undefined);
  assert.equal(placeOf([]), undefined);
});

test("sidebar keeps the menu's groups, subgroups and pages in order, without the cards' lines at any level", () => {
  assert.deepEqual(
    sidebar.map((top) => top.label),
    ["The Orc Factory", "Flight Recorder"],
  );
  const lines = JSON.stringify(sidebar).includes('"line"');
  assert.equal(lines, false, "the sidebar still holds a card's line");
  menu.forEach((top, i) => {
    assert.equal(sidebar[i]?.items.length, top.items.length);
  });
  const subgroups = sidebar.flatMap((top) => top.items.filter((item) => typeof item === "object" && "items" in item));
  assert.deepEqual(
    subgroups.map((item) => item.label),
    ["How it works", "What it found"],
  );
});
