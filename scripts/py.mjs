// Runs the project's venv Python (Windows or Unix layout) with the given arguments.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

const venv = join(process.cwd(), "backend", ".venv");
const py = process.platform === "win32" ? join(venv, "Scripts", "python.exe") : join(venv, "bin", "python");
if (!existsSync(py)) {
  console.error("Backend venv missing. Run: npm run setup");
  process.exit(1);
}
const r = spawnSync(py, process.argv.slice(2), { stdio: "inherit" });
process.exit(r.status ?? 1);
