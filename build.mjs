// Copies the site to dist/, which is what gets deployed. _routes.json keeps the worker off the static files.
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";

const FILES = [
  "index.html", "styles.css", "_headers", "_worker.js", "agents.js", "analyze.js", "checker.js", "clause-model.js", "clause-model.json",
  "data.js", "desk.js", "logic.js", "script.js", "site.js", "site-actions.js", "agent-manifest.json", "agent-mcp.json", "links.json",
  "challenge_desk.hocon", "challenge_desk.network.json", "runtime", "bridge", ".well-known",
];
rmSync("dist", { recursive: true, force: true });
mkdirSync("dist");
for (const f of FILES) cpSync(f, `dist/${f}`, { recursive: true });
writeFileSync("dist/_routes.json", JSON.stringify({ version: 1, include: ["/api/*", "/mcp"], exclude: [] }));
