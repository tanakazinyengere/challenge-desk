import assert from "node:assert/strict";
import test from "node:test";
import { analyzeRules } from "../analyze.js";

const me = { age: 24, isStudent: true, country: "Zimbabwe" };
const kinds = (r) => r.found.map((f) => `${f.kind}:${f.effect}`).sort();

test("finds what shuts a person out and quotes it", () => {
  const teens = analyzeRules("Are aged 13 to 18 at the time of registration.", me);
  assert.equal(teens.verdict, "blocked");
  assert.equal(teens.found[0].sentence, "Are aged 13 to 18 at the time of registration.");
  const usOnly = analyzeRules("The contest is open only to legal residents of the United States who are at least 18 years old.", me);
  assert.deepEqual(kinds(usOnly), ["age:fine", "country:blocks"]);
  const except = analyzeRules("Open worldwide, excluding residents of Brazil, Cuba and North Korea.", { ...me, country: "Cuba" });
  assert.equal(except.verdict, "blocked");
});

test("leaves judges and staff out of it, and never clears what it was not told", () => {
  assert.deepEqual(analyzeRules("Employees of the sponsor under the age of 30 are not eligible.", me).found, []);
  assert.equal(analyzeRules("Open to current students worldwide.", {}).verdict, "check");
  assert.equal(analyzeRules("Judging takes place from 1 to 5 January.", me).verdict, "clear");
});

test("residency lists and wrapped lines", () => {
  const include = analyzeRules("You must be a resident of Canada, France or Japan to enter.", me);
  assert.equal(include.verdict, "blocked");
  const mustBe = analyzeRules("Participants must be individuals who are legal United States residents and are not ineligible to win.", me);
  assert.equal(mustBe.verdict, "blocked");
  // A PDF line break must not cut "no" off the front of a rule.
  const wrapped = analyzeRules("All projects must be created during the contest, so no\npre-existing projects are permitted.", me);
  assert.match(wrapped.found[0].sentence, /no pre-existing projects/);
});
