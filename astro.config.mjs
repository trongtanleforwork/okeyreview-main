import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://okeyreview.com",
  integrations: [sitemap()],
  build: { format: "directory" },
});