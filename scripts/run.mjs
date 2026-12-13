// Uruchamia narzędzie z node_modules z wielką literą dysku w ścieżce roboczej.
// Na Windows terminal VS Code potrafi podać "f:\" zamiast "F:\". Vitest ładuje
// wtedy swoje moduły dwa razy i testy kończą się błędem, także w Strykerze.
import { spawnSync } from "node:child_process";
import path from "node:path";

const tools = {
  vitest: "vitest/vitest.mjs",
  stryker: "@stryker-mutator/core/bin/stryker.js",
};

const [tool, ...args] = process.argv.slice(2);
if (!Object.hasOwn(tools, tool)) {
  console.error(`Nieznane narzędzie: ${tool}`);
  process.exit(1);
}

const cwd = process.cwd().replace(/^[a-z]:/, (drive) => drive.toUpperCase());
const script = path.join(cwd, "node_modules", tools[tool]);
const result = spawnSync(process.execPath, [script, ...args], {
  cwd,
  stdio: "inherit",
});
if (result.error) console.error(result.error);
process.exit(result.status ?? 1);
