import type { ResultSet } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import type { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";
import * as schema from "./schema";

/** Wspólny typ bazy i transakcji, dzięki czemu repozytoria działają w obu. */
export type Database = BaseSQLiteDatabase<"async", ResultSet, typeof schema>;

export const DEFAULT_DATABASE_URL = "file:local.db";

/**
 * Wewnątrz transakcji należy czekać tylko na zapytania do bazy. Plik SQLite ma jedną
 * blokadę zapisu, więc transakcja wstrzymana na czymś innym powoduje błąd SQLITE_BUSY
 * w równoległych żądaniach.
 */
export function createDatabase(url: string, authToken?: string) {
  return drizzle({ connection: { url, authToken }, schema });
}

let database: ReturnType<typeof createDatabase> | undefined;

/** Baza aplikacji. Łączy się przy pierwszym użyciu, więc `next build` jej nie potrzebuje. */
export function getDatabase() {
  database ??= createDatabase(
    process.env.DATABASE_URL || DEFAULT_DATABASE_URL,
    process.env.DATABASE_AUTH_TOKEN,
  );
  return database;
}
