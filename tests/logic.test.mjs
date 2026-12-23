import assert from "node:assert/strict";
import test from "node:test";
import { calendarFile, checkEligibility, findChallenge, search } from "../logic.js";

const now = Date.parse("2026-12-23T12:00:00Z");
const verdict = (id, profile) => checkEligibility(findChallenge(id), profile, now).verdict;

test("verdicts follow the rules and never say yes when something is unknown", () => {
  const adultStudent = { age: 24, isStudent: true, country: "Zimbabwe" };
  assert.equal(verdict("cognizant-agentic-web", adultStudent), "yes");
  assert.equal(verdict("cognizant-agentic-web", { ...adultStudent, country: "Brazil" }), "no");
  assert.equal(verdict("cognizant-agentic-web", {}), "check");
  assert.equal(verdict("checkpoint-lineage", adultStudent), "no");
  assert.equal(verdict("forgehacks-dec-2026", { ...adultStudent, isStudent: false }), "no");
  assert.equal(verdict("zyrelyx-global-ai", adultStudent), "yes");
  assert.equal(verdict("zyrelyx-global-ai", { ...adultStudent, age: 17 }), "no");
});

test("search sorts by closing date and the calendar holds one event each", () => {
  const rows = search({ cashOnly: true }, now);
  assert.ok(rows.length > 3 && rows.every((r) => r.cash));
  assert.deepEqual(rows.map((r) => r.closes), rows.map((r) => r.closes).sort());
  assert.equal(calendarFile(["zindi-farmedge", "nope"], now).match(/BEGIN:VEVENT/g).length, 1);
});
