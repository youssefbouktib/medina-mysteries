// Starts the Flask API (port 5050) and the Vite dev server (port 5173) together. Ctrl+C stops both.
// Other ports (e.g. a second copy next to a running one): API_PORT=5051 WEB_PORT=5174 node scripts/dev.mjs
import { spawn } from "node:child_process";
import { join } from "node:path";

const win = process.platform === "win32";
const py = join("backend", ".venv", win ? "Scripts/python.exe" : "bin/python");
const apiPort = process.env.API_PORT || process.env.PORT || "5050";
const webPort = process.env.WEB_PORT || "5173";
const env = { ...process.env, PORT: apiPort, API_URL: process.env.API_URL || `http://127.0.0.1:${apiPort}` };
const procs = [
  ["api", spawn(py, ["backend/run.py"], { stdio: ["ignore", "pipe", "pipe"], env })],
  ["web", spawn(win ? "npm.cmd" : "npm", ["run", "dev", "--", "--host", "127.0.0.1", "--port", webPort, "--strictPort"], { cwd: "frontend", stdio: ["ignore", "pipe", "pipe"], shell: win, env })],
];
for (const [name, p] of procs) {
  const tag = name === "api" ? "\x1b[36m[api]\x1b[0m" : "\x1b[33m[web]\x1b[0m";
  const out = (d) => process.stdout.write(d.toString().split(/\r?\n/).filter(Boolean).map((l) => `${tag} ${l}\n`).join(""));
  p.stdout.on("data", out);
  p.stderr.on("data", out);
  p.on("exit", (code) => {
    console.log(`${tag} exited (${code}); stopping everything.`);
    stopAll();
  });
}
let stopping = false;
function stopAll() {
  if (stopping) return;
  stopping = true;
  for (const [, p] of procs) {
    if (p.exitCode !== null) continue;
    if (win) spawn("taskkill", ["/pid", String(p.pid), "/T", "/F"], { stdio: "ignore" });
    else p.kill("SIGTERM");
  }
  setTimeout(() => process.exit(0), 500);
}
process.on("SIGINT", stopAll);
process.on("SIGTERM", stopAll);
console.log(`Medina Mysteries: open http://127.0.0.1:${webPort}  (API on http://127.0.0.1:${apiPort})`);
