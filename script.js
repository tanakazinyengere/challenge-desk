// The page. The assistant's actions call the same App.page methods the buttons call.
import { countryOptions } from "./checker.js";
import { mount as mountChecker } from "./desk.js";
import { CHECKED } from "./data.js";
import { calendarFile, checkEligibility, daysLeft, findChallenge, search } from "./logic.js";

const KEY = "challenge-desk/v1";
const LABEL = { yes: "You can enter", no: "Not for you", check: "Check first" };

export class App {
  static page = new App();

  constructor() {
    this.state = { profile: {}, saved: [], cashOnly: false };
    try {
      Object.assign(this.state, JSON.parse(globalThis.localStorage?.getItem(KEY) || "{}"));
    } catch {
      // A private window or a broken value: start empty.
    }
  }

  getState() {
    return { profile: { ...this.state.profile }, saved: [...this.state.saved], cashOnly: this.state.cashOnly, checked: CHECKED };
  }

  setProfile({ age, isStudent, country }) {
    const profile = { ...this.state.profile };
    if (age !== undefined) profile.age = age;
    if (isStudent !== undefined) profile.isStudent = isStudent;
    if (country !== undefined) profile.country = country;
    this.state.profile = profile;
    this.commit();
    return { ok: true, profile: { ...profile }, verdicts: this.rows().map((r) => ({ id: r.id, verdict: r.check.verdict })) };
  }

  save(id, keep = true) {
    if (!findChallenge(id)) return { ok: false, reason: `There is no challenge with id ${id}.` };
    const set = new Set(this.state.saved);
    if (keep) set.add(id);
    else set.delete(id);
    this.state.saved = [...set];
    this.commit();
    return { ok: true, saved: [...this.state.saved] };
  }

  downloadCalendar(ids) {
    const chosen = ids?.length ? ids : this.state.saved;
    if (!chosen.length) return { ok: false, reason: "Nothing is saved yet. Save a challenge first." };
    const url = URL.createObjectURL(new Blob([calendarFile(chosen)], { type: "text/calendar" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "challenge-deadlines.ics";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { ok: true, file: "challenge-deadlines.ics", events: chosen.length };
  }

  rows() {
    return search({ cashOnly: this.state.cashOnly }).map((row) => ({ ...row, check: checkEligibility(findChallenge(row.id), this.state.profile) }));
  }

  commit() {
    try {
      globalThis.localStorage?.setItem(KEY, JSON.stringify(this.state));
    } catch {
      // Storage can be off; the page still works for this visit.
    }
    this.render();
  }

  render() {
    const board = document.querySelector("#board");
    if (!board) return;
    const rows = this.rows();
    board.replaceChildren(...rows.map((r) => this.card(r)));
    const counts = rows.reduce((n, r) => ({ ...n, [r.check.verdict]: (n[r.check.verdict] || 0) + 1 }), {});
    document.querySelector("#tally").textContent = `${rows.length} open · ${counts.yes || 0} you can enter · ${counts.no || 0} not for you · ${counts.check || 0} to check`;
    document.querySelector("#saved-count").textContent = String(this.state.saved.length);
    document.dispatchEvent(new Event("desk:profile"));
  }

  card(r) {
    const c = findChallenge(r.id);
    const el = (tag, cls, text) => {
      const node = document.createElement(tag);
      if (cls) node.className = cls;
      if (text !== undefined) node.textContent = text;
      return node;
    };
    const item = el("li", `row ${r.check.verdict}`);
    const clock = el("div", "clock");
    const left = daysLeft(c.closes);
    clock.append(el("strong", "", String(left)), el("span", "", left === 1 ? "day" : "days"));
    const body = el("div", "body");
    body.append(el("h3", "", c.name), el("p", "meta", `${c.host} · ${c.platform} · closes ${new Date(c.closes).toUTCString().slice(5, 16)}`), el("p", "prize", c.prize));
    body.append(el("p", "verdict", `${LABEL[r.check.verdict]}${r.check.reasons.length ? ": " + r.check.reasons.join(" ") : ""}`));
    const more = el("details");
    more.append(el("summary", "", "What the rules say"));
    for (const quote of c.quotes) more.append(el("blockquote", "", quote));
    more.append(el("p", "needs", "You will need: " + c.needs.join("; ") + "."));
    const source = el("a", "", "Open the source");
    source.href = c.url;
    source.target = "_blank";
    source.rel = "noopener";
    more.append(source);
    const saved = this.state.saved.includes(c.id);
    const button = el("button", "save", saved ? "Saved" : "Save");
    button.type = "button";
    button.setAttribute("aria-pressed", String(saved));
    button.addEventListener("click", () => this.save(c.id, !saved));
    body.append(more, button);
    item.append(clock, body);
    return item;
  }

  mount() {
    const form = document.querySelector("#you");
    const { profile, cashOnly } = this.state;
    countryOptions(form.country);
    form.age.value = profile.age ?? "";
    form.student.value = typeof profile.isStudent === "boolean" ? String(profile.isStudent) : "";
    form.country.value = profile.country ?? "";
    form.cash.checked = cashOnly;
    // The cash box sits by the board, outside the form's element, so listen on the page.
    document.addEventListener("input", (event) => {
      if (event.target.form !== form) return;
      const age = Number.parseInt(form.age.value, 10);
      this.state.profile = {
        ...(Number.isInteger(age) ? { age } : {}),
        ...(form.student.value ? { isStudent: form.student.value === "true" } : {}),
        ...(form.country.value ? { country: form.country.value } : {}),
      };
      this.state.cashOnly = form.cash.checked;
      this.commit();
    });
    form.addEventListener("submit", (event) => event.preventDefault());
    document.querySelector("#calendar").addEventListener("click", () => {
      const result = this.downloadCalendar();
      document.querySelector("#calendar-note").textContent = result.ok ? `Downloaded ${result.events} deadline(s).` : result.reason;
    });
    mountChecker(() => this.getState().profile);
    this.render();
  }
}

if (typeof window !== "undefined" && document.querySelector("#you")) App.page.mount();
