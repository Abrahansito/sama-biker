import { defineConfig } from "@playwright/test";

const existingUrl = process.env.PLAYWRIGHT_BASE_URL;
const baseURL = existingUrl ?? "http://127.0.0.1:3101";

export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  use: { baseURL, channel: process.env.PLAYWRIGHT_CHANNEL || undefined },
  webServer: existingUrl ? undefined : {
    command: "pnpm dev --hostname 127.0.0.1 --port 3101",
    url: baseURL,
    timeout: 120_000,
  },
});
