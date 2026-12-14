import { randomUUID } from "node:crypto";
import path from "node:path";
import { inject, vi } from "vitest";
import { createDatabase, getDatabase } from "@/server/db/client";
import { runMigrations } from "@/server/db/migrate";

/**
 * Nowa baza w osobnym pliku, z migracjami. Nie `:memory:`, bo transakcja libSQL
 * może otworzyć nowe połączenie, które zobaczyłoby pustą bazę.
 */
export async function createTestDatabase() {
  const db = createDatabase(newDatabaseUrl());
  await runMigrations(db);
  return db;
}

/** Nowa baza, z której korzystają też endpointy. Wywołać najwyżej raz w pliku testów. */
export async function createAppDatabase() {
  vi.stubEnv("DATABASE_URL", newDatabaseUrl());
  const db = getDatabase();
  await runMigrations(db);
  return db;
}

function newDatabaseUrl(): string {
  const file = path.join(inject("databaseDirectory"), `${randomUUID()}.db`);
  return `file:${file.replaceAll("\\", "/")}`;
}
