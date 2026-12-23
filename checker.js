// "Paste the rules": patterns say what a line means for you, the model finds lines the patterns miss.
import { analyzeRules, COUNTRIES, sentences } from "./analyze.js";
import { likelyRules } from "./clause-model.js";

const CHIP = { blocks: "Shuts you out", check: "Check this", fine: "You pass", read: "Read this" };
const ORDER = { blocks: 0, check: 1, read: 2, fine: 3 };

let model = null;
export async function loadModel() {
  if (!model) {
    const file = new URL("clause-model.json", import.meta.url);
    model = await (await fetch(file)).json();
  }
  return model;
}

// One answer from both readers. Also used by the assistant's action.
export function check(text, profile, trained) {
  const base = analyzeRules(text, profile);
  const found = base.found.filter((f) => f.kind !== "ip" || f.effect !== "fine");
  const seen = new Set(found.map((f) => f.sentence));
  const extra = trained ? likelyRules(trained, sentences(text)).filter((x) => !seen.has(x.sentence)) : [];
  for (const x of extra) found.push({ kind: "read", label: "Who may enter", sentence: x.sentence, effect: "read", why: "Our model marks this as a rule about entering." });
  found.sort((a, b) => ORDER[a.effect] - ORDER[b.effect]);
  const has = (effect) => found.some((f) => f.effect === effect);
  const verdict = has("blocks") ? "blocked" : has("check") ? "check" : found.length ? "open" : "none";
  return { verdict, found, section: base.section, english: base.english, read: base.read };
}

export const HEADLINE = {
  blocked: "A rule here shuts you out",
  check: "Check these before you build",
  open: "No rule here blocks you that I can check",
  none: "I found no entry rules in this text",
};
const UNDER = {
  blocked: "Read the quoted line. If it looks wrong, check your age, student status and country.",
  check: "Each line below is copied from what you pasted.",
  open: "That is not a yes. Read the lines below before you start.",
  none: "Do not take that as a yes. Paste the eligibility part of the rules.",
};

export const SAMPLE = `Sample rules, written for this page. Not a real contest.

Green Data Sprint: open worldwide! Build anything that helps a farmer.

1. Eligibility
Entrants must be at least eighteen (18) years of age at the time of entry.
Teams may have up to four members, and each person may join only one team.
Employees of the organiser and their families may not take part.

2. Submissions
Projects must be built during the contest period. Pre-existing work is not allowed.
Submit a public repository and a video under three minutes.

7. Prizes
The first prize is $5,000, paid by bank transfer.
Cash prizes are open only to residents of Canada and the United States.`;

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};

export function show(result, into) {
  const head = el("div", `answer ${result.verdict}`);
  head.append(el("h2", "", HEADLINE[result.verdict]), el("p", "", UNDER[result.verdict]));
  const nodes = [head];
  if (!result.english) nodes.push(el("p", "warn", "This does not look like English. I only read English rules."));
  const list = el("ul", "clauses");
  result.found.forEach((f, i) => {
    const item = el("li", `clause ${f.effect}`);
    item.style.setProperty("--i", Math.min(i, 12));
    const top = el("p", "clause-top");
    top.append(el("span", "chip", CHIP[f.effect]), el("span", "kind", f.label));
    item.append(top, el("blockquote", "", f.sentence), el("p", "why", f.why));
    list.append(item);
  });
  nodes.push(list);
  if (result.section) {
    const more = el("details", "whole");
    more.append(el("summary", "", "The eligibility section, whole"), el("pre", "", result.section));
    nodes.push(more);
  }
  nodes.push(el("p", "limit", `Read ${result.read} lines. It can miss a rule, so the organiser's page is the authority.`));
  into.replaceChildren(...nodes);
}

export function countryOptions(select) {
  const kept = select.value;
  const names = COUNTRIES.filter((c) => c !== "Crimea" && c !== "Quebec").sort();
  select.replaceChildren(new Option("Not said", ""), ...names.map((c) => new Option(c, c)));
  select.value = kept;
}

export function mount(getProfile) {
  const form = document.querySelector("#paste");
  if (!form) return;
  const box = form.querySelector("textarea");
  const out = document.querySelector("#result");
  const note = form.querySelector("#paste-note");
  let shown = false;

  const run = async (scroll) => {
    const text = box.value.trim();
    if (text.length < 40) {
      note.textContent = "Paste the rules first. A few lines are enough.";
      box.focus();
      return;
    }
    note.textContent = "";
    let trained = null;
    try {
      trained = await loadModel();
    } catch {
      note.textContent = "The model did not load, so only the pattern check ran.";
    }
    show(check(text, getProfile(), trained), out);
    shown = true;
    if (scroll && matchMedia("(max-width: 899px)").matches) out.scrollIntoView({ block: "start" });
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    run(true);
  });
  form.querySelector("#sample").addEventListener("click", () => {
    box.value = SAMPLE;
    run(true);
  });
  document.addEventListener("desk:profile", () => shown && run(false));
}
