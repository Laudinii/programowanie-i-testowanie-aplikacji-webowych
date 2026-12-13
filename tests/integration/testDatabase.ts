import { randomUUID } from "node:crypto";
import path from "node:path";
import { inject } from "vitest";
import { createDatabase } from "@/server/db/client";
import { runMigrations } from "@/server/db/migrate";

/**
 * Nowa baza w osobnym pliku, z migracjami. Nie `:memory:`, bo transakcja libSQL
 * może otworzyć nowe połączenie, które zobaczyłoby pustą bazę.
 */
export async function createTestDatabase() {
  const file = path.join(inject("databaseDirectory"), `${randomUUID()}.db`);
  const db = createDatabase(`file:${file.replaceAll("\\", "/")}`);
  await runMigrations(db);
  return db;
}
