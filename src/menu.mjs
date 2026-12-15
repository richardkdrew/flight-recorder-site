// The site's menu, written once (docs/specs/start-here.md): five groups, each label starting with what it is about (the
// factory or Flight Recorder) and each holding one kind of page, each with its label, a line for its card on the front
// page, and its pages in Starlight's sidebar form, in order.
// astro.config.mjs builds Starlight's sidebar from it, so each page's place above its title follows it
// (src/components/PageTitle.astro), and src/components/MenuCards.astro shows one card per group on the front page.
// Plain JavaScript holding data only, since astro.config.mjs imports it. A new page joins a group here.

/** @typedef {string | { label: string, link: string }} MenuItem A docs page's id, or a page Astro builds, with its label. */
/** @typedef {{ label: string, line: string, items: MenuItem[] }} MenuGroup */

/** @type {MenuGroup[]} */
export const menu = [
  {
    label: "The factory: start here",
    line: "What the words mean, and every part of the factory in one picture.",
    items: ["terms", "architecture"],
  },
  {
    label: "The factory: how it works",
    line: "Each idea the factory rests on, a page each.",
    items: [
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
    label: "The factory: stories",
    line: "Problems Flight Recorder found in the factory, and how each was fixed.",
    items: [
      "stories/the-proposal-that-was-built",
      "stories/the-file-the-harness-would-not-write",
      "stories/guessed-event-values",
      "stories/adrs-that-piled-up",
    ],
  },
  {
    label: "Flight Recorder: the record",
    line: "Every published event of Flight Recorder's own changes, as it happened.",
    items: [{ label: "Timeline", link: "/timeline/" }],
  },
  {
    label: "Flight Recorder: answers",
    line: "Ask the record a question, read the answers a model prepared from it, and see what live questions cost.",
    items: [
      { label: "Live questions", link: "/live/" },
      // After the timeline in the sidebar, as AC21 asks.
      { label: "Prepared answers", link: "/answers/" },
      "live/paid-for",
    ],
  },
];

/** Starlight's `sidebar` setting: the menu's groups without their cards' lines. */
export const sidebar = menu.map(({ label, items }) => ({ label, items }));
