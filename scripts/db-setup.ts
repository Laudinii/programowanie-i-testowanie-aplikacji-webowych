// Migracje i dane początkowe. Można uruchamiać wielokrotnie.
import { createDatabase, DEFAULT_DATABASE_URL } from "@/server/db/client";
import { runMigrations } from "@/server/db/migrate";
import { seed } from "@/server/db/seed";

async function main() {
  const url = process.env.DATABASE_URL || DEFAULT_DATABASE_URL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || undefined;
  if (!url.startsWith("file:") && !adminPassword) {
    throw new Error("Dla bazy online ustaw SEED_ADMIN_PASSWORD, bo hasło testowe jest jawne");
  }

  const db = createDatabase(url, process.env.DATABASE_AUTH_TOKEN);
  try {
    await runMigrations(db);
    await seed(db, adminPassword);
  } finally {
    db.$client.close();
  }
  console.log("Baza jest gotowa");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
