import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4185";
export default defineConfig({
  testDir: "./playwright/ssg",
  use: { baseURL, locale: "fr-FR", serviceWorkers: "block" },
  webServer: {
    command: "pnpm preview --host 127.0.0.1 --port 4185 --strictPort",
    url: baseURL,
  },
});
