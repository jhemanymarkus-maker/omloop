import { defineConfig, devices } from "@playwright/test";

const POORT = 3100;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  retries: 0,
  reporter: [["list"]],
  timeout: 90_000,
  use: {
    baseURL: `http://localhost:${POORT}`,
    locale: "nl-NL",
    timezoneId: "Europe/Amsterdam",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    // WebKit is de motor van Safari op de iPhone.
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: {
    command: `npx next build && npx next start -p ${POORT}`,
    url: `http://localhost:${POORT}`,
    reuseExistingServer: true,
    timeout: 240_000,
    // De schermtests draaien altijd in demo-modus: ze mogen nooit de echte sleutel gebruiken.
    env: { ANTHROPIC_API_KEY: "", SCAN_TOEGANGSCODE: "" },
  },
});
