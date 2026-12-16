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

/** The menu of docs/specs/orc-factory-first.md (AC102, which replaces AC74's five groups): its two groups, in order,
 * each with its card's line (AC104), its subgroup's label, its items (a page, or the subgroup and its pages) and all its
 * pages in order. docs/specs/live-two-pages.md (AC113) adds /live/retro/ straight after /live/. */
const group = (label, line, items) => ({
  label,
  line,
  items,
  subgroup: items.find((item) => typeof item !== "string").label,
  pages: items.flatMap((item) => (typeof item === "string" ? [item] : item.pages)),
});

export const menu = [
  group("The Orc Factory", "How a change moves through the factory, what checks each step, and what it runs on.", [
    "/architecture/",
    { label: "How it works", pages: concepts.map((page) => page.path) },
    "/terms/",
  ]),
  group("Flight Recorder", "Ask the record a question, read what it found, or browse every event.", [
    "/live/",
    "/live/retro/",
    "/answers/",
    timeline,
    { label: "What it found", pages: stories.map((page) => page.path) },
    "/live/paid-for/",
  ]),
];

/** The timeline's sections, in order, with their deliveries' pull requests and titles: the sixteen of the table of
 * change titles in docs/specs/data-and-core-0-8.md (AC90, which replaces AC37's and AC82's seven). */
export const deliveries = [
  { name: "flight-ask", title: "Asking the record questions", pullRequest: pull(2) },
  { name: "flight-retro", title: "A retro of recent changes", pullRequest: pull(8) },
  { name: "flight-propose", title: "Proposals for the factory", pullRequest: pull(14) },
  { name: "front-door", title: "A README and checks on every pull request", pullRequest: pull(17) },
  { name: "curated-export", title: "Exporting the record for this site", pullRequest: pull(20) },
  { name: "retro-private-detail", title: "Keeping private detail out of the retro", pullRequest: pull(22) },
  { name: "prepared-answers", title: "Answers prepared ahead of time", pullRequest: pull(25) },
  { name: "counted-answers", title: "Counts worked out by code, not the model", pullRequest: pull(30) },
  { name: "site-link", title: "A link to this site from the README", pullRequest: pull(32) },
  { name: "retro-facts", title: "Counted facts for the retro", pullRequest: pull(33) },
  { name: "robust-timing-tests", title: "Timing tests that hold on a busy machine", pullRequest: pull(34) },
  { name: "live-questions", title: "Packing the core for live questions", pullRequest: pull(35) },
  { name: "release-files", title: "Attaching the core to each release", pullRequest: pull(36) },
  { name: "parallel-acceptance-tests", title: "Acceptance tests run all at once", pullRequest: pull(37) },
  { name: "audit-fix", title: "Clearing two security advisories", pullRequest: pull(38) },
  { name: "npmrc-note", title: "Correcting the note on .npmrc", pullRequest: pull(39) },
];

/** A change's title, by its name (AC82, AC90). */
export const changeTitle = (name) => {
  const found = deliveries.find((delivery) => delivery.name === name);
  if (!found) throw new Error(`no title for the change ${name}`);
  return found.title;
};

export const costSentences =
  "cost_usd is the harness's estimate of each run at API prices, not money spent: the factory runs on subscriptions. " +
  "Codex runs record no estimate, so their cost_usd is null.";
