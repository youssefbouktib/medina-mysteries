// One-time setup: Python venv + backend deps, frontend deps, and a .env copied from .env.example.
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const run = (cmd, args, opts = {}) => {
  console.log(`> ${cmd} ${args.join(" ")}`);
  const r = spawnSync(cmd, args, { stdio: "inherit", shell: process.platform === "win32", ...opts });
  if (r.status !== 0) process.exit(r.status ?? 1);
};

const win = process.platform === "win32";
const venv = join("backend", ".venv");
const py = win ? join(venv, "Scripts", "python.exe") : join(venv, "bin", "python");
if (!existsSync(py)) run(win ? "py" : "python3", win ? ["-3", "-m", "venv", venv] : ["-m", "venv", venv]);
run(py, ["-m", "pip", "install", "-q", "-r", join("backend", "requirements-dev.txt")]);
run("npm", ["install", "--no-audit", "--no-fund"], { cwd: "frontend" });
if (!existsSync(".env")) {
  copyFileSync(".env.example", ".env");
  console.log("Created .env (mock provider). Add your free Groq key there for real AI suspects.");
}
console.log("\nSetup done. Start with: npm run dev");
