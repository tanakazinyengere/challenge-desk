// Pure rules. The page, the site actions and the bridge for other agent sites all use
// these, so an agent and a person always get the same answer. No model decides eligibility.
import { CHALLENGES, CHECKED } from "./data.js";

const DAY = 86400000;

export function daysLeft(iso, now = Date.now()) {
  return Math.ceil((Date.parse(iso) - now) / DAY);
}

export function findChallenge(id) {
  return CHALLENGES.find((c) => c.id === id) || null;
}

export function search({ query = "", cashOnly = false, closingWithinDays } = {}, now = Date.now()) {
  const words = String(query).toLowerCase().split(/\s+/).filter(Boolean);
  return CHALLENGES.filter((c) => {
    if (Date.parse(c.closes) < now) return false;
    if (cashOnly && !c.cash) return false;
    if (Number.isInteger(closingWithinDays) && daysLeft(c.closes, now) > closingWithinDays) return false;
    const text = [c.name, c.host, c.platform, c.prize, ...c.needs].join(" ").toLowerCase();
    return words.every((w) => text.includes(w));
  })
    .sort((a, b) => Date.parse(a.closes) - Date.parse(b.closes))
    .map((c) => ({ id: c.id, name: c.name, host: c.host, platform: c.platform, closes: c.closes, daysLeft: daysLeft(c.closes, now), prize: c.prize, cash: c.cash }));
}

/**
 * profile: {age?: integer, isStudent?: boolean, country?: string}
 * verdict: "yes" | "no" | "check" (check means: not enough read or told to say yes).
 */
export function checkEligibility(c, profile = {}, now = Date.now()) {
  const no = [];
  const unsure = [];
  const { age, isStudent, country } = profile;
  if (Date.parse(c.closes) < now) no.push("It has closed.");
  if (c.joinBy && Date.parse(c.joinBy) < now) no.push("The date for joining has passed.");
  if (c.minAge || c.maxAge) {
    if (!Number.isInteger(age)) unsure.push("It has an age rule and your age is not set.");
    else if (c.minAge && age < c.minAge) no.push(`You must be at least ${c.minAge}.`);
    else if (c.maxAge && age > c.maxAge) no.push(`It is for ages ${c.minAge || 0} to ${c.maxAge} only.`);
  }
  if (c.studentsOnly) {
    if (typeof isStudent !== "boolean") unsure.push("It is for students and you have not said whether you are one.");
    else if (!isStudent) no.push("It is for current students only.");
  }
  if (c.excluded && country) {
    if (c.excluded.some((x) => x.toLowerCase() === String(country).toLowerCase())) no.push(`Residents of ${country} are excluded.`);
  }
  if (c.excluded && !country) unsure.push("It excludes some countries and yours is not set.");
  if (!c.rulesRead) unsure.push("Its full eligibility wording has not been read yet: open the source before you rely on it.");
  return { id: c.id, name: c.name, verdict: no.length ? "no" : unsure.length ? "check" : "yes", reasons: no.length ? no : unsure, quotes: c.quotes, source: c.url, checked: CHECKED };
}

export function checkAll(profile, now = Date.now()) {
  return search({}, now).map((row) => checkEligibility(findChallenge(row.id), profile, now));
}

export function rules(id) {
  const c = findChallenge(id);
  if (!c) return { ok: false, reason: `There is no challenge with id ${id}.` };
  return { ok: true, id: c.id, name: c.name, closes: c.closes, joinBy: c.joinBy || null, prize: c.prize, quotes: c.quotes, needs: c.needs, source: c.url, rulesRead: c.rulesRead, checked: CHECKED };
}

const stamp = (iso) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s) => String(s).replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n");

export function calendarFile(ids, now = Date.now()) {
  const events = ids.map(findChallenge).filter(Boolean).map((c) => [
    "BEGIN:VEVENT",
    `UID:${c.id}@challenge-desk`,
    `DTSTAMP:${stamp(new Date(now).toISOString())}`,
    `DTSTART:${stamp(c.closes)}`,
    `SUMMARY:${esc("Closes: " + c.name)}`,
    `DESCRIPTION:${esc(c.prize + " | " + c.url)}`,
    "BEGIN:VALARM", "TRIGGER:-P3D", "ACTION:DISPLAY", `DESCRIPTION:${esc(c.name + " closes in 3 days")}`, "END:VALARM",
    "END:VEVENT",
  ].join("\r\n"));
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Challenge Desk//EN", ...events, "END:VCALENDAR", ""].join("\r\n");
}
