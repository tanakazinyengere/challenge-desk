// Trains the clause model: node tools/train.mjs data
// data/<set>/<page>.txt are the pages listed in docs/measurement.md, as plain text. They are not redistributed here,
// and the labels are line numbers, so they match only the copies read on 23 December 2026. The test pages are never read here.
import fs from "node:fs";
import { sentences } from "../analyze.js";
import { features, score } from "../clause-model.js";

const LABELS = {
  eval: { p1: [21, 23, 24, 25], p6: [103, 104, 106, 109, 111, 112, 113, 115, 143], p7: [5, 10, 14, 23, 35],
    p8: [9, 11, 12, 15, 24, 26, 33, 35, 36, 37, 38, 60, 78], p9: [0, 13], p10: [], p11: [83], p16: [43, 51, 80, 81, 85, 86, 87, 89], p19: [] },
  eval3: { p1: [35, 36, 37, 38, 40, 42, 57, 109], p2: [38, 41, 42, 43, 46, 51], p3: [28, 30, 31, 32, 33], p4: [22, 23, 26, 30, 36, 37, 52],
    p8: [33, 35, 36, 38, 40], p10: [9, 191, 197, 203] },
  eval2: { p1: [8, 9, 11, 13, 14, 30, 31], p2: [19, 21, 26, 28, 30, 32, 34, 68], p3: [8, 9, 10], p4: [22, 23, 25, 26, 30, 33, 37, 50],
    p5: [20, 21, 29], p6: [16, 23, 24, 25, 26, 48], p8: [5, 14, 15, 16, 18], p9: [24, 26, 40, 41, 42, 44, 46, 48, 50, 67],
    p10: [37, 40, 41, 42, 43, 46, 47, 105, 148], p11: [61, 64, 65, 68, 69, 70, 73, 89, 113, 137], p12: [16, 18, 70] },
};
const base = process.argv[2];
const pages = [];
for (const [set, byPage] of Object.entries(LABELS)) {
  for (const [p, pos] of Object.entries(byPage)) {
    const all = sentences(fs.readFileSync(`${base}/${set}/${p}.txt`, "utf8"));
    const yes = new Set(pos);
    pages.push({ all, rows: all.map((s, i) => ({ i, y: yes.has(i) ? 1 : 0, len: s.length })).filter((r) => r.len > 12) });
  }
}

function train(set, epochs = 60, rate = 0.5, l2 = 2e-4) {
  const rows = set.flatMap((p) => p.rows.map((r) => ({ f: features(p.all, r.i), y: r.y })));
  const pos = rows.filter((r) => r.y).length, boost = Math.sqrt((rows.length - pos) / pos);
  const w = {};
  let b = -2, seed = 7;
  const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let e = 0; e < epochs; e++) {
    for (let k = rows.length - 1; k > 0; k--) { const j = Math.floor(rand() * (k + 1)); [rows[k], rows[j]] = [rows[j], rows[k]]; }
    const eta = rate / (1 + e / 10);
    for (const { f, y } of rows) {
      const n = Math.sqrt(f.length);
      const z = f.reduce((s, k) => s + (w[k] || 0), 0) / n + b;
      const g = (1 / (1 + Math.exp(-z)) - y) * (y ? boost : 1);
      for (const k of f) w[k] = (w[k] || 0) * (1 - eta * l2) - (eta * g) / n;
      b -= eta * g * 0.2;
    }
  }
  return { w, b, threshold: 0.5 };
}

// Leave one page out, to pick the threshold without touching the test set.
const scored = [];
for (let h = 0; h < pages.length; h++) {
  const m = train(pages.filter((_, i) => i !== h), 30);
  for (const r of pages[h].rows) scored.push({ p: score(m, pages[h].all, r.i), y: r.y });
}
const positives = scored.filter((s) => s.y).length;
let best = { f2: 0 };
for (let t = 0.05; t < 0.96; t += 0.025) {
  const hit = scored.filter((s) => s.p >= t && s.y).length, shown = scored.filter((s) => s.p >= t).length;
  const R = hit / positives, P = shown ? hit / shown : 0, f2 = P && R ? (5 * P * R) / (4 * P + R) : 0;
  if (f2 > best.f2) best = { f2, t: +t.toFixed(3), R, P };
}
const model = train(pages);
model.threshold = best.t;
for (const k of Object.keys(model.w)) {
  if (Math.abs(model.w[k]) < 0.08) delete model.w[k];
  else model.w[k] = +model.w[k].toFixed(3);
}
model.b = +model.b.toFixed(3);
model.trained = { pages: pages.length, lines: scored.length, ruleLines: positives };
fs.writeFileSync(new URL("../clause-model.json", import.meta.url), JSON.stringify(model));
console.log(`pages ${pages.length} | lines ${scored.length} | rule lines ${positives} | leave-one-page-out recall ${(100 * best.R).toFixed(0)}% precision ${(100 * best.P).toFixed(0)}% at ${best.t} | features ${Object.keys(model.w).length}`);
