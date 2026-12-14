import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://localhost:3100";

export default defineConfig({
  testDir: "tests/e2e",
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // Osobna baza, aby testy nie zmieniały danych w local.db.
    // Puste hasło oznacza jawne hasło testowe, nawet gdy plik .env podaje inne.
    env: { DATABASE_URL: "file:e2e.db", SEED_ADMIN_PASSWORD: "" },
    command:
      "node scripts/remove-e2e-db.mjs && npm run db:setup && npm run build && npm start -- --port 3100",
    url: baseURL,
    timeout: 180_000,
    reuseExistingServer: false,
  },
});
