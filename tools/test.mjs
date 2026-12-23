// node tools/test.mjs data/test tools/test-labels.json
import fs from "node:fs";
import { analyzeRules, sentences } from "../analyze.js";
import { likelyRules } from "../clause-model.js";

const [dir, labelFile] = process.argv.slice(2);
const model = JSON.parse(fs.readFileSync(new URL("../clause-model.json", import.meta.url)));
const labels = JSON.parse(fs.readFileSync(labelFile));
const norm = (s) => s.replace(/\b[A-Za-z]+(?:-[a-z]+)? \((\d{1,3})\)/g, "$1").replace(/\s+/g, " ").toLowerCase();
const has = (list, n) => list.some((s) => norm(s).includes(norm(n)));
const sum = { total: 0, patterns: 0, model: 0, both: 0 };
for (const [page, l] of Object.entries(labels)) {
  const text = fs.readFileSync(`${dir}/${page}.txt`, "utf8");
  const a = analyzeRules(text, { age: 24, isStudent: true, country: "Zimbabwe" }).found.filter((f) => f.kind !== "ip").map((f) => f.sentence);
  const m = likelyRules(model, sentences(text)).map((x) => x.sentence);
  const both = [...new Set([...a, ...m])];
  const missed = l.clauses.filter(([, n]) => !has(both, n));
  sum.total += l.clauses.length;
  for (const [, n] of l.clauses) { if (has(a, n)) sum.patterns++; if (has(m, n)) sum.model++; if (has(both, n)) sum.both++; }
  console.log(`== ${page}: quoted ${both.length} | missed: ${missed.map((x) => x.join(":")).join(" | ") || "none"}`);
  m.filter((s) => !a.includes(s)).forEach((s) => console.log(`   + ${s.replace(/\s+/g, " ").slice(0, 80)}`));
}
console.log(`patterns ${sum.patterns}/${sum.total} | model ${sum.model}/${sum.total} | together ${sum.both}/${sum.total}`);
