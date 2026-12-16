// The site's menu, written once (docs/specs/orc-factory-first.md, AC102 and AC104, and docs/specs/live-two-pages.md,
// AC113, which adds the Retro page after the Ask page): two groups by subject, The Orc
// Factory and Flight Recorder, each with its card's line on the front page and its items in Starlight's sidebar form, in
// order. An item is a page or a subgroup of pages (`How it works`, `What it found`), which Starlight nests.
// astro.config.mjs builds Starlight's sidebar from it, so each page's place above its title follows it
// (src/components/PageTitle.astro), and src/components/MenuCards.astro shows one card per group on the front page.
// Plain JavaScript holding data only, since astro.config.mjs imports it. A new page joins a group here.

/**
 * A docs page's id; a docs page with a sidebar label of its own (`{ slug, label }`, its title staying as it is); or a
 * page Astro builds, with its label (`{ label, link }`).
 * @typedef {string | { slug: string, label: string } | { label: string, link: string }} MenuPage
 */
/** @typedef {{ label: string, items: MenuPage[] }} MenuSubgroup A subgroup: its label, and its pages. */
/** @typedef {{ label: string, line: string, items: (MenuPage | MenuSubgroup)[] }} MenuGroup */

/** @type {MenuGroup[]} */
export const menu = [
  {
    label: "The Orc Factory",
    line: "How a change moves through the factory, what checks each step, and what it runs on.",
    items: [
      "architecture",
      {
        label: "How it works",
        items: [
          "concepts/stages-and-gates",
          "concepts/different-vendors",
          // The menu's label; the page's title stays `Acceptance tests frozen before the build`.
          { slug: "concepts/frozen-tests", label: "Tests frozen before the build" },
          "concepts/breaking-reviews",
          "concepts/escalations",
          "concepts/pull-request-record",
          "concepts/event-log",
          "concepts/evals",
        ],
      },
      "terms",
    ],
  },
  {
    label: "Flight Recorder",
    line: "Ask the record a question, read what it found, or browse every event.",
    items: [
      { label: "Ask a question", link: "/live/" },
      { label: "Run a retro", link: "/live/retro/" },
      { label: "Prepared answers", link: "/answers/" },
      { label: "Timeline", link: "/timeline/" },
      {
        label: "What it found",
        items: [
          "stories/the-proposal-that-was-built",
          "stories/the-file-the-harness-would-not-write",
          "stories/guessed-event-values",
          "stories/adrs-that-piled-up",
        ],
      },
      // The menu's label; the page's title stays `How live questions are paid for`.
      { slug: "live/paid-for", label: "What live questions cost" },
    ],
  },
];

/** An item, and any items under it, without the cards' lines, which Starlight's sidebar schema does not take. */
const withoutLines = (item) => {
  if (typeof item === "string" || !("items" in item)) return item;
  return { label: item.label, items: item.items.map(withoutLines) };
};

/** Starlight's `sidebar` setting: the menu's groups, and their subgroups, without the cards' lines. */
export const sidebar = menu.map(withoutLines);
