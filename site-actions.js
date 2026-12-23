// What the agents can do on this page. Reads use logic.js; writes use the page's methods.
import { check, loadModel } from "./checker.js";
import { CHALLENGES } from "./data.js";
import { checkAll, checkEligibility, findChallenge, rules, search } from "./logic.js";
import { App } from "./script.js";

const profileSchema = {
  age: { type: "integer", minimum: 5, maximum: 120, description: "The visitor's age, only if they said it." },
  isStudent: { type: "boolean", description: "Whether they are a current student, only if they said." },
  country: { type: "string", maxLength: 60, description: "Country they live in, in English, only if they said." },
};
const ids = () => CHALLENGES.map((c) => c.id);
const object = (properties, required = []) => ({ type: "object", additionalProperties: false, properties, required });

export function registerActions(actions) {
  actions.register({
    name: "search_challenges",
    description: "List open competitions sorted by closing date, with ids, prize and days left. Call it first to learn the ids.",
    effect: "read",
    inputSchema: object({
      query: { type: "string", maxLength: 80, description: "Words that must appear, such as Zindi or video." },
      cashOnly: { type: "boolean", description: "Only cash prizes." },
      closingWithinDays: { type: "integer", minimum: 1, maximum: 400, description: "Only those closing within this many days." },
    }),
    execute: (args) => ({ challenges: search(args) }),
  });
  actions.register({
    name: "check_eligibility",
    description: "Decide whether this person can enter, from the published rules: yes, no or check, with the reasons, the quoted rule and the source. Give id for one challenge, or omit it for all. Uses the page's saved details for anything you omit.",
    effect: "read",
    inputSchema: object({ id: { type: "string", enum: ids() }, ...profileSchema }),
    execute: ({ id, ...given }) => {
      const profile = { ...App.page.getState().profile, ...given };
      return id ? checkEligibility(findChallenge(id), profile) : { results: checkAll(profile) };
    },
  });
  actions.register({
    name: "check_rules_text",
    description: "Read the rules of any contest, as text, and return each line that decides whether this person may enter, quoted, with blocks, check, fine or read. Not finding a rule is not a yes.",
    effect: "read",
    inputSchema: object({ text: { type: "string", minLength: 40, maxLength: 60000, description: "The rules text, as copied from the contest page." }, ...profileSchema }, ["text"]),
    execute: async ({ text, ...given }) => {
      const result = check(text, { ...App.page.getState().profile, ...given }, await loadModel());
      return { verdict: result.verdict, lines: result.found.slice(0, 14).map((f) => ({ effect: f.effect, about: f.label, quote: f.sentence.slice(0, 400) })) };
    },
  });
  actions.register({
    name: "get_rules",
    description: "The quoted rules, what an entry needs, the closing time and the source link for one challenge.",
    effect: "read",
    inputSchema: object({ id: { type: "string", enum: ids() } }, ["id"]),
    execute: ({ id }) => rules(id),
  });
  actions.register({
    name: "set_profile",
    description: "Put the visitor's age, student status or country into the page so every row shows their verdict. Call it only with what they said.",
    effect: "write",
    inputSchema: object(profileSchema),
    execute: (args) => App.page.setProfile(args),
  });
  actions.register({
    name: "save_challenge",
    description: "Add or remove one challenge on the visitor's shortlist on this page.",
    effect: "write",
    inputSchema: object({ id: { type: "string", enum: ids() }, keep: { type: "boolean", description: "false removes it." } }, ["id"]),
    execute: ({ id, keep = true }) => App.page.save(id, keep),
  });
  actions.register({
    name: "download_calendar",
    description: "Download a calendar file with the closing dates and a reminder three days before. Omit ids to use the shortlist. Call it only when the visitor asks.",
    effect: "write",
    inputSchema: object({ ids: { type: "array", items: { type: "string", enum: ids() } } }),
    execute: ({ ids: chosen }) => App.page.downloadCalendar(chosen),
  });
}
