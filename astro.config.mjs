import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { externalLinks } from "./src/lib/external-links";
import { inlineDiagrams } from "./src/lib/inline-diagrams";

export default defineConfig({
  output: "static",
  site: "https://osim.dev",
  integrations: [
    inlineDiagrams(),
    externalLinks(),
    sitemap({
      filter: (page) => !page.includes("/pi"),
    }),
  ],
});
