// A page's place in the menu (AC103 of docs/specs/orc-factory-first.md): the top group of Starlight's sidebar that holds
// the current page at any depth, and the page's place among all that group's pages, read in sidebar order, subgroups
// included. src/components/PageTitle.astro shows it above each page's title (`The Orc Factory · 3 of 10`); the subgroup
// is not shown, since the sidebar beside the page shows it.
// Pure, with no imports, so Node's own test runner can run its tests directly (tests/place.test.ts).

/** The part of a Starlight sidebar entry this reads: a link, or a group of entries. */
export type SidebarEntry =
  | { type: "link"; label: string; isCurrent: boolean }
  | { type: "group"; label: string; entries: readonly SidebarEntry[] };

/** Where a page sits: its top group's label, its place among the group's pages (from 1), and how many there are. */
export interface Place {
  group: string;
  place: number;
  count: number;
}

/** Every link under an entry, in sidebar order. */
function links(entry: SidebarEntry): { isCurrent: boolean }[] {
  return entry.type === "link" ? [entry] : entry.entries.flatMap(links);
}

/** The current page's place in the sidebar, or undefined for a page in no top group (the front page, the 404 page). */
export function placeOf(sidebar: readonly SidebarEntry[]): Place | undefined {
  for (const entry of sidebar) {
    if (entry.type !== "group") continue;
    const pages = links(entry);
    const at = pages.findIndex((link) => link.isCurrent);
    if (at >= 0) return { group: entry.label, place: at + 1, count: pages.length };
  }
  return undefined;
}
