// The site: Astro with Starlight, built to static files in dist/. Starlight's settings, plus one stylesheet of the site's
// own (src/styles/site.css) and an override of Starlight's PageTitle (src/components/PageTitle.astro) (ADR 0005, which
// supersedes ADR 0004 only for the live pages' scripts). The sidebar is the menu in src/menu.mjs, written once there
// for the sidebar and the front page's cards (docs/specs/front-door-and-map.md).
import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";
import { sidebar } from "./src/menu.mjs";

export default defineConfig({
  integrations: [
    starlight({
      title: "Flight Recorder",
      social: [{ icon: "github", label: "GitHub", href: "https://github.com/richardkdrew/flight-recorder" }],
      customCss: ["./src/styles/site.css"],
      // Wraps Starlight's own PageTitle: a page's place in its sidebar group before the <h1>, a story's status, the lede.
      components: { PageTitle: "./src/components/PageTitle.astro" },
      // The menu's two groups and their subgroups, in order; the acceptance tests check it (AC102). PageTitle reads each
      // page's top group and place from Starlight's sidebar, so the place line follows it.
      sidebar,
    }),
  ],
});
