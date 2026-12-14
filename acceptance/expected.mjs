// What docs/specs/site.md says the site holds, for the acceptance tests to compare against.
// The published data's own values (event ids, pull requests, times) come from data/events.jsonl, read by events.mjs.

export const repository = "https://github.com/richardkdrew/flight-recorder";
export const pull = (number) => `${repository}/pull/${number}`;

/** The concept pages, in the sidebar's order, with their titles. */
export const concepts = [
  { path: "/concepts/stages-and-gates/", title: "Stages and gates" },
  { path: "/concepts/different-vendors/", title: "Builders and reviewers from different vendors" },
  { path: "/concepts/frozen-tests/", title: "Acceptance tests frozen before the build" },
  { path: "/concepts/breaking-reviews/", title: "Reviews that break the code on purpose" },
  { path: "/concepts/escalations/", title: "Escalations" },
  { path: "/concepts/pull-request-record/", title: "The pull request as the record" },
  { path: "/concepts/event-log/", title: "The event log" },
  { path: "/concepts/evals/", title: "The evals" },
];

/** The stories, in the sidebar's order, as the Approach's table gives them; three status sentences are now AC44's
 * (docs/specs/fresh-data.md). */
export const stories = [
  {
    path: "/stories/the-proposal-that-was-built/",
    title: "The proposal that was built",
    notes: ["788ff2b71b1e434381f668a79f02c6e4"],
    links: [pull(2), pull(14)],
    status: `Fixed in the factory's change "an agent that stops early keeps its work", its pull request #71.`,
  },
  {
    path: "/stories/the-file-the-harness-would-not-write/",
    title: "The file the harness would not write",
    notes: ["363e4286772a4247b703e03fa98b0f84", "8c461ce65c9347feadd08f25c40da53a"],
    links: [pull(19)],
    status:
      "Fixed in Flight Recorder by pull request #19, and in the factory by its pull request #81: agents still may not write such files, and the design agent is now told to list them as jobs for the owner.",
  },
  {
    path: "/stories/guessed-event-values/",
    title: "Guessed event values",
    notes: ["1f37e9893fa64548ade71e7af37f1b5e"],
    links: [`${repository}/blob/main/docs/ARCHITECTURE.md`],
    status:
      "Fixed in Flight Recorder by the table of orc's real event values in its ARCHITECTURE.md, and in the factory by its pull request #81: the values are written down, and the design agent is now told to take them from there.",
  },
  {
    path: "/stories/adrs-that-piled-up/",
    title: "ADRs that piled up",
    notes: ["ec0bc2dcdc5d4b8cb879952029d0745c", "cecd157a8dd54ae3b5b94e7ba2d4d4e1"],
    links: [pull(14)],
    status:
      "Fixed in the factory by its pull request #81: the design agent is now told to edit an unmerged ADR in place, and orc removes a draft the agent empties.",
  },
];

export const timeline = "/timeline/";

/** Every page the sidebar lists, in its order. */
export const sidebar = [...concepts.map((page) => page.path), ...stories.map((page) => page.path), timeline];

/** Every page the spec names, the front page included. */
export const pages = ["/", ...sidebar];

/** The menu of docs/specs/front-door-and-map.md (AC64): its four groups, in order, each with its pages in order. */
export const menu = [
  { label: "See it run", pages: ["/live/", timeline] },
  { label: "How it works", pages: ["/architecture/", ...concepts.map((page) => page.path)] },
  { label: "What happened", pages: [...stories.map((page) => page.path), "/answers/"] },
  { label: "What it costs", pages: ["/live/paid-for/"] },
];

/** The timeline's sections, in order, with their deliveries' pull requests: AC37's seven (docs/specs/fresh-data.md). */
export const deliveries = [
  { name: "flight-ask", pullRequest: pull(2) },
  { name: "flight-retro", pullRequest: pull(8) },
  { name: "flight-propose", pullRequest: pull(14) },
  { name: "front-door", pullRequest: pull(17) },
  { name: "curated-export", pullRequest: pull(20) },
  { name: "retro-private-detail", pullRequest: pull(22) },
  { name: "prepared-answers", pullRequest: pull(25) },
];

export const costSentences =
  "cost_usd is the harness's estimate of each run at API prices, not money spent: the factory runs on subscriptions. " +
  "Codex runs record no estimate, so their cost_usd is null.";
