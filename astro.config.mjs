// The site: Astro with Starlight, built to static files in dist/. Only Starlight's own settings; no CSS or layout (ADR 0001).
import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";

export default defineConfig({
  integrations: [
    starlight({
      title: "Flight Recorder",
      social: [{ icon: "github", label: "GitHub", href: "https://github.com/richardkdrew/flight-recorder" }],
      // The order the spec's Approach lists them in; the acceptance tests check it (AC2).
      sidebar: [
        {
          label: "How the factory works",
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
          label: "Stories",
          items: [
            "stories/the-proposal-that-was-built",
            "stories/the-file-the-harness-would-not-write",
            "stories/guessed-event-values",
            "stories/adrs-that-piled-up",
          ],
        },
        { label: "Timeline", link: "/timeline/" },
        // After the timeline, which keeps AC2's order of the earlier pages (AC21 of docs/specs/prepared-answers.md).
        { label: "Prepared answers", link: "/answers/" },
      ],
    }),
  ],
});
