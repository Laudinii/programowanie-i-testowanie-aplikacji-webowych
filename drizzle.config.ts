import { defineConfig } from "drizzle-kit";

// Służy tylko do generowania migracji (npm run db:generate), więc nie łączy się z bazą.
export default defineConfig({
  dialect: "sqlite",
  schema: "./src/server/db/schema.ts",
  out: "./src/server/db/migrations",
});
