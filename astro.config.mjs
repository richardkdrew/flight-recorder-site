// The site: Astro with Starlight, built to static files in dist/. Starlight's settings, plus one stylesheet of the site's
// own (src/styles/site.css) and an override of Starlight's PageTitle (src/components/PageTitle.astro) (ADR 0004).
import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";

export default defineConfig({
  // Lightning CSS, one of Vite's own dependencies, compiles the CSS instead of PostCSS, so that the stylesheet's named
  // breakpoints (@custom-media, which no browser reads yet) are written out as plain media queries in dist/; Vite's
  // minify pass alone leaves them unresolved. scripts/check_site.py fails the build if one is left.
  vite: { css: { transformer: "lightningcss", lightningcss: { drafts: { customMedia: true } } } },
  integrations: [
    starlight({
      title: "Flight Recorder",
      social: [{ icon: "github", label: "GitHub", href: "https://github.com/richardkdrew/flight-recorder" }],
      customCss: ["./src/styles/site.css"],
      // Wraps Starlight's own PageTitle: a page's place in its sidebar group before the <h1>, a story's status, the lede.
      components: { PageTitle: "./src/components/PageTitle.astro" },
      // The order the spec's Approach lists them in; the acceptance tests check it (AC2). PageTitle reads each page's
      // group label and place from here.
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
        {
          // The front page's section of the same name; it keeps AC2's and AC21's order of the two pages.
          label: "The record",
          items: [
            { label: "Timeline", link: "/timeline/" },
            { label: "Prepared answers", link: "/answers/" },
          ],
        },
      ],
    }),
  ],
});
