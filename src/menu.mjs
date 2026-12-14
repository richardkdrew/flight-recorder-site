// The site's menu, written once (docs/specs/front-door-and-map.md): four groups, by what a visitor wants to do, each
// with its label, a line for its card on the front page, and its pages in Starlight's sidebar form, in order.
// astro.config.mjs builds Starlight's sidebar from it, so each page's place above its title follows it
// (src/components/PageTitle.astro), and src/components/MenuCards.astro shows one card per group on the front page.
// Plain JavaScript holding data only, since astro.config.mjs imports it. A new page joins a group here.

/** @typedef {string | { label: string, link: string }} MenuItem A docs page's id, or a page Astro builds, with its label. */
/** @typedef {{ label: string, line: string, items: MenuItem[] }} MenuGroup */

/** @type {MenuGroup[]} */
export const menu = [
  {
    label: "See it run",
    line: "Ask the record a question, or read every event as it happened.",
    items: [
      { label: "Live questions", link: "/live/" },
      { label: "Timeline", link: "/timeline/" },
    ],
  },
  {
    label: "How it works",
    line: "The whole system in one picture, then each idea it rests on.",
    items: [
      "architecture",
      "concepts/stages-and-gates",
      "concepts/different-vendors",
      "concepts/frozen-tests",
      "concepts/breaking-reviews",
      "concepts/escalations",
      "concepts/pull-request-record",
      "concepts/event-log",
      "concepts/evals",
    ],
  },
  {
    label: "What happened",
    line: "Problems the factory found in itself, and answers a model wrote from the record.",
    items: [
      "stories/the-proposal-that-was-built",
      "stories/the-file-the-harness-would-not-write",
      "stories/guessed-event-values",
      "stories/adrs-that-piled-up",
      // After the timeline in the sidebar, as AC21 asks.
      { label: "Prepared answers", link: "/answers/" },
    ],
  },
  {
    label: "What it costs",
    line: "How live questions are paid for, and what they have cost so far.",
    items: ["live/paid-for"],
  },
];

/** Starlight's `sidebar` setting: the menu's groups without their cards' lines. */
export const sidebar = menu.map(({ label, items }) => ({ label, items }));
