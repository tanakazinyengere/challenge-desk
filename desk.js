// The check form: a link or the rules text, the five agents shown as they work, and pages you watch for changes.
import { merge } from "./agents.js";
import { sentences } from "./analyze.js";
import { loadModel, SAMPLE, show } from "./checker.js";

const WATCH = "challenge-desk/watch";
const AGENTS = [["scout", "Scout", "opens the page and its rules"], ["reader", "Reader", "patterns and our own model"], ["analyst", "Analyst", "an AI points at rule lines"], ["auditor", "Auditor", "strikes out what the page does not say"], ["skeptic", "Skeptic", "a second AI argues back"]];

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};
const fingerprint = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
};

// What changed in the lines that decide entry, between the last visit and now.
export function changes(before, lines, quotes) {
  const now = new Set(lines.map(fingerprint));
  const old = new Set(before.lines);
  return {
    gone: before.quotes.filter((q) => sentences(q).some((s) => !now.has(fingerprint(s)))),
    added: quotes.filter((q) => sentences(q).some((s) => !old.has(fingerprint(s)))),
  };
}

const watched = () => {
  try { return JSON.parse(localStorage.getItem(WATCH) || "[]"); } catch { return []; }
};
const keep = (list) => {
  try { localStorage.setItem(WATCH, JSON.stringify(list.slice(0, 20))); } catch { /* storage is off */ }
};

// Reads the server's events one line at a time.
async function stream(body, onEvent) {
  const res = await fetch("api/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).error || "The server did not answer.");
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let rest = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    const parts = (rest + value).split("\n");
    rest = parts.pop();
    for (const line of parts) if (line) onEvent(JSON.parse(line));
  }
}

export function mount(getProfile) {
  const form = document.querySelector("#paste");
  if (!form) return;
  const box = form.querySelector("textarea");
  const useAi = form.querySelector("#use-ai");
  const note = form.querySelector("#paste-note");
  const out = document.querySelector("#result");
  const trail = document.querySelector("#trail");
  const extras = document.querySelector("#extras");
  let last = null, ticket = 0;

  const draw = () => {
    const rows = new Map(AGENTS.map(([id, name, job]) => {
      const row = el("li", "");
      row.append(el("span", "dot"), el("strong", "", name), el("span", "job", job), el("span", "time"));
      return [id, row];
    }));
    trail.replaceChildren(...rows.values());
    rows.get("scout").className = "busy";
    trail.hidden = false;
    return rows;
  };

  const render = () => {
    if (!last) return null;
    const result = merge(last.text, getProfile(), last.trained, last.claims);
    show(result, out);
    return result;
  };

  const watchButton = (url, result) => {
    const button = el("button", "save", "Watch this page for rule changes");
    button.type = "button";
    button.addEventListener("click", () => {
      const entry = { url, at: new Date().toISOString(), quotes: result.found.map((f) => f.sentence), lines: sentences(last.text).map(fingerprint) };
      keep([entry, ...watched().filter((w) => w.url !== url)]);
      button.textContent = "Watching. Check again any time below.";
      button.disabled = true;
      list();
    });
    return button;
  };

  const list = () => {
    const holder = document.querySelector("#watched");
    const all = watched();
    holder.hidden = !all.length;
    holder.querySelector("ul").replaceChildren(...all.map((w) => {
      const item = el("li", "");
      const again = el("button", "save", "Check again");
      again.type = "button";
      again.addEventListener("click", () => { box.value = w.url; run(true, w); });
      const stop = el("button", "save", "Stop");
      stop.type = "button";
      stop.addEventListener("click", () => { keep(watched().filter((x) => x.url !== w.url)); list(); });
      item.append(el("p", "", w.url), el("p", "meta", `Saved ${w.at.slice(0, 10)}`), again, stop);
      return item;
    }));
  };

  const report = (before, result) => {
    const { gone, added } = changes(before, sentences(last.text), result.found.map((f) => f.sentence));
    const card = el("div", `answer ${gone.length || added.length ? "check" : "open"}`);
    card.append(el("h2", "", gone.length || added.length ? "The rules changed since you saved them" : "No rule line has changed"));
    for (const [title, quotes] of [["Now gone or reworded", gone], ["New", added]]) {
      if (!quotes.length) continue;
      card.append(el("p", "", title));
      for (const q of quotes.slice(0, 8)) card.append(el("blockquote", "", q));
    }
    return card;
  };

  async function run(scroll, before) {
    const value = box.value.trim();
    const url = /^https?:\/\/\S+$/i.test(value) ? value.replace(/^http:/i, "https:") : "";
    if (!url && value.length < 40) {
      note.textContent = "Paste a link, or a few lines of the rules.";
      box.focus();
      return;
    }
    const mine = ++ticket;
    note.textContent = "";
    extras.replaceChildren();
    trail.hidden = true;
    let trained = null;
    try { trained = await loadModel(); } catch { note.textContent = "Our model did not load, so only the patterns ran."; }
    if (scroll && matchMedia("(max-width: 899px)").matches) document.querySelector(".side").scrollIntoView({ block: "start" });
    // Pasted text gets an instant answer in the browser; the AI readers then add to it.
    last = url ? null : { text: value, claims: [], trained };
    render();
    if (!url && !useAi.checked) return;
    if (url && !useAi.checked) {
      note.textContent = "A link is opened by our server. Turn the AI readers on, or paste the text.";
      return;
    }
    const rows = draw();
    if (url) out.replaceChildren(el("div", "answer waiting", "Reading the page…"));
    let text = value, failed = "", done = null;
    try {
      await stream(url ? { url } : { text: value }, (e) => {
        if (mine !== ticket) return;
        if (e.step === "error") { failed = e.note; return; }
        if (e.text) text = e.text;
        if (e.pages) extras.append(el("p", "limit", "Read from: " + e.pages.join("  ")));
        if (e.step === "done") {
          done = e;
          if (e.note) note.textContent = e.note;
          for (const row of rows.values()) if (row.className !== "done") row.className = "skipped";
          return;
        }
        const row = rows.get(e.step);
        row.className = "done";
        row.querySelector(".job").textContent = e.note;
        row.querySelector(".time").textContent = e.ms < 1000 ? `${e.ms} ms` : `${(e.ms / 1000).toFixed(1)} s`;
        if (row.nextElementSibling) row.nextElementSibling.className = "busy";
      });
    } catch (error) {
      failed = error.message;
    }
    if (mine !== ticket) return;
    if (!done) {
      trail.hidden = true;
      note.textContent = url ? `${failed || "The server did not answer."}` : "The AI readers are unreachable. This is what runs in your browser.";
      if (url) out.replaceChildren(el("div", "answer none", "I could not read that link. Open it, copy the rules and paste them here, or use the “Check this page” bookmark."));
      return;
    }
    last = { text, claims: done.claims, trained };
    const result = render();
    if (before) out.prepend(report(before, result));
    if (url) extras.prepend(watchButton(url, result));
  }

  form.addEventListener("submit", (event) => { event.preventDefault(); run(true); });
  form.querySelector("#sample").addEventListener("click", () => { box.value = SAMPLE; run(true); });
  document.addEventListener("desk:profile", () => render());
  list();
  // The "Check this page" bookmark hands the text over in the address fragment, which browsers do not send to servers.
  if (location.hash.startsWith("#text=")) {
    try { box.value = decodeURIComponent(location.hash.slice(6)); } catch { box.value = ""; }
    history.replaceState(null, "", location.pathname);
    if (box.value) run(true);
  }
}
