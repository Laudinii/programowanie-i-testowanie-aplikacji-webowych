import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    databaseDirectory: string;
  }
}

/**
 * Wspólny katalog na bazy testowe. Usuwany dopiero po zakończeniu procesów z testami,
 * bo na Windows sterownik trzyma plik bazy otwarty także po zamknięciu połączenia.
 */
export default async function setup(project: TestProject) {
  const directory = await mkdtemp(path.join(tmpdir(), "mini-sklep-"));
  project.provide("databaseDirectory", directory);
  return () => rm(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
}
