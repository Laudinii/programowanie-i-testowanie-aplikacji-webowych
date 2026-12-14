// Usuwa bazę testów E2E, aby każde uruchomienie zaczynało od danych z seeda.
import { rmSync } from "node:fs";

for (const suffix of ["", "-journal", "-wal", "-shm"]) {
  rmSync(`e2e.db${suffix}`, { force: true });
}
