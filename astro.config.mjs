import { defineConfig, fontProviders } from "astro/config";
import sitemap from "@astrojs/sitemap";

const google = {
  provider: fontProviders.google(),
  fallbacks: ["sans-serif"],
  styles: ["normal"],
  subsets: ["latin"],
};

export default defineConfig({
  site: "https://okeyreview.com",
  integrations: [sitemap()],
  build: { format: "directory" },
  fonts: [
    { ...google, name: "Bricolage Grotesque", cssVariable: "--font-bricolage", weights: [700, 800] },
    { ...google, name: "Source Sans 3", cssVariable: "--font-source-sans", weights: [400, 600] },
  ],
});
