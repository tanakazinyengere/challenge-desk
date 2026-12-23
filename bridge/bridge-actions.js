// Reads that other agent sites may run through this site. They return only what the
// public page shows and take the details as arguments, so nothing about a visitor of
// this site is involved. No write is shared.
import { CHALLENGES } from "../data.js";
import { checkAll, checkEligibility, findChallenge, rules, search } from "../logic.js";

const EVERY_SITE = ["*"];
const object = (properties, required = []) => ({ type: "object", additionalProperties: false, properties, required });
const id = { type: "string", enum: CHALLENGES.map((c) => c.id) };

export function registerActions(actions) {
  const shared = (definition) => actions.register({ effect: "read", availability: "bridge", callerOrigins: EVERY_SITE, ...definition });
  shared({
    name: "search_challenges",
    description: "List open competitions sorted by closing date, with ids, prize and days left.",
    inputSchema: object({ query: { type: "string", maxLength: 80 }, cashOnly: { type: "boolean" }, closingWithinDays: { type: "integer", minimum: 1, maximum: 400 } }),
    execute: (args) => ({ challenges: search(args) }),
  });
  shared({
    name: "check_eligibility",
    description: "Whether a person with these details can enter: yes, no or check, with reasons, the quoted rule and the source.",
    inputSchema: object({ id, age: { type: "integer", minimum: 5, maximum: 120 }, isStudent: { type: "boolean" }, country: { type: "string", maxLength: 60 } }),
    execute: ({ id: one, ...profile }) => (one ? checkEligibility(findChallenge(one), profile) : { results: checkAll(profile) }),
  });
  shared({
    name: "get_rules",
    description: "The quoted rules, entry needs, closing time and source link for one challenge.",
    inputSchema: object({ id }, ["id"]),
    execute: (args) => rules(args.id),
  });
}
