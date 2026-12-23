import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { check, SAMPLE } from "../checker.js";

const model = JSON.parse(fs.readFileSync(new URL("../clause-model.json", import.meta.url)));
const me = { age: 24, isStudent: true, country: "Zimbabwe" };

test("the sample hides a residency rule at the bottom and it is found", () => {
  const result = check(SAMPLE, me, model);
  assert.equal(result.verdict, "blocked");
  assert.match(result.found[0].sentence, /only to residents of Canada/);
});

test("the model adds lines the patterns do not catch", () => {
  const without = check(SAMPLE, me, null).found.length;
  assert.ok(check(SAMPLE, me, model).found.length > without);
});

test("text with no rules is not a yes", () => {
  const result = check("We love data. Come and have fun with us this weekend, snacks provided.", me, model);
  assert.equal(result.verdict, "none");
});
