// A small sentence classifier we trained ourselves: does this line decide who may enter or win?
// Logistic regression over words, with the line's place on the page. It runs in the browser; nothing is sent anywhere.
import { COUNTRIES } from "./analyze.js";

const COUNTRY = new RegExp(`\\b(?:${COUNTRIES.join("|")}|U\\.S\\.|Korea)\\b`, "g");
const HEADING = /^(?:\d{1,2}(?:\.\d{1,2})*[.)]?\s*|#+\s*|\*+\s*)*(?:participant |contest )?(?:eligib|who (?:can|may)|ineligib)/i;

const words = (s) =>
  s.replace(COUNTRY, " xcountry ").toLowerCase()
    .replace(/\b(1[3-9]|2\d)\b/g, " xage ")
    .replace(/\d+/g, " xnum ")
    .match(/[a-z]+/g) || [];

export function features(all, i) {
  const s = all[i], w = words(s).slice(0, 90), f = new Set(["bias"]);
  w.forEach((t, k) => { f.add(t); if (k) f.add(`${w[k - 1]}_${t}`); });
  for (let k = i; k >= Math.max(0, i - 15); k--) if (all[k].length < 90 && HEADING.test(all[k])) { f.add("@under-heading"); break; }
  // A list item takes its meaning from the line that opens the list.
  for (let k = i - 1; k >= Math.max(0, i - 6); k--) {
    if (all[k].endsWith(":")) { words(all[k]).slice(-8).forEach((t) => f.add(`@list:${t}`)); break; }
  }
  f.add(w.length < 6 ? "@short" : w.length > 40 ? "@long" : "@mid");
  return [...f];
}

export const score = (model, all, i) => {
  const f = features(all, i);
  // Scale by length so a long legal paragraph does not win on word count alone.
  const z = f.reduce((sum, k) => sum + (model.w[k] || 0), 0) / Math.sqrt(f.length) + model.b;
  return 1 / (1 + Math.exp(-z));
};

// The lines the model would have you read, best first.
export function likelyRules(model, all, max = 14) {
  return all.map((s, i) => ({ sentence: s, i, p: s.length > 12 ? score(model, all, i) : 0 }))
    .filter((x) => x.p >= model.threshold)
    .sort((a, b) => b.p - a.p)
    .slice(0, max)
    .sort((a, b) => a.i - b.i);
}
