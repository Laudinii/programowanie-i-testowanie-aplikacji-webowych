import { migrate } from "drizzle-orm/libsql/migrator";
import type { createDatabase } from "./client";

export function runMigrations(db: ReturnType<typeof createDatabase>): Promise<void> {
  return migrate(db, { migrationsFolder: "src/server/db/migrations" });
}
