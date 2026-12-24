// Reads any contest's rules and returns every clause that could shut a person out, each with the sentence it came from.
// Plain pattern matching, no model: the same text always gives the same answer and nothing leaves the browser.
// It can miss things, so it also pulls out the whole eligibility section for the person to read,
// and it never says "you can enter". English only.

export const COUNTRIES = ("Afghanistan,Albania,Algeria,Angola,Argentina,Armenia,Australia,Austria,Azerbaijan,Bahrain,Bangladesh,Belarus,Belgium,Benin,Bolivia,Bosnia,Botswana,Brazil," +
  "Bulgaria,Burkina Faso,Burundi,Cambodia,Cameroon,Canada,Chad,Chile,China,Colombia,Congo,Costa Rica,Croatia,Cuba,Cyprus,Czech Republic,Denmark,Ecuador,Egypt,El Salvador," +
  "Eritrea,Estonia,Eswatini,Ethiopia,Finland,France,Gabon,Gambia,Georgia,Germany,Ghana,Greece,Guatemala,Guinea,Haiti,Honduras,Hong Kong,Hungary,Iceland,India,Indonesia,Iran," +
  "Iraq,Ireland,Israel,Italy,Jamaica,Japan,Jordan,Kazakhstan,Kenya,Kuwait,Kyrgyzstan,Laos,Latvia,Lebanon,Lesotho,Liberia,Libya,Lithuania,Luxembourg,Madagascar,Malawi,Malaysia," +
  "Mali,Malta,Mauritania,Mauritius,Mexico,Moldova,Mongolia,Montenegro,Morocco,Mozambique,Myanmar,Namibia,Nepal,Netherlands,New Zealand,Nicaragua,Niger,Nigeria,North Korea," +
  "Norway,Oman,Pakistan,Panama,Paraguay,Peru,Philippines,Poland,Portugal,Qatar,Quebec,Romania,Russia,Rwanda,Saudi Arabia,Senegal,Serbia,Sierra Leone,Singapore,Slovakia,Slovenia," +
  "Somalia,South Africa,South Korea,South Sudan,Spain,Sri Lanka,Sudan,Sweden,Switzerland,Syria,Taiwan,Tajikistan,Tanzania,Thailand,Togo,Tunisia,Turkey,Uganda,Ukraine," +
  "United Arab Emirates,United Kingdom,United States,Uruguay,Uzbekistan,Venezuela,Vietnam,Yemen,Zambia,Zimbabwe,Crimea").split(",");

const ALIASES = { "South Korea": /\bSouth Korea\b|(?<!North )\bKorea\b/, "United States": /\b(?:U\.?S\.?A?\.?|United States(?: of America)?)(?![A-Za-z])/, "United Kingdom": /\b(?:U\.K\.|UK|United Kingdom|Great Britain)(?![A-Za-z])/, Russia: /\bRussian?\b/, Congo: /\bCongo\b/ };
const has = (sentence, name) => (ALIASES[name] || new RegExp(`\\b${name}\\b`)).test(sentence);
export const namesIn = (sentence) => COUNTRIES.filter((c) => has(sentence, c));

export function sentences(text) {
  return String(text)
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    // PDFs and copied pages wrap in the middle of a sentence; a cut sentence can read as its opposite.
    .replace(/([,:]|\b(?:of|and|or|the|in|to|a|an|be|is|are|not|no|following)) ?\n+ ?(?=\S)/g, "$1 ")
    .replace(/([^.!?;\n]) ?\n ?(?=[a-z(])/g, "$1 ")
    // Lawyers write "eighteen (18)" and "two (2)".
    .replace(/\b[A-Za-z]+(?:-[a-z]+)? \((\d{1,3})\)/g, "$1")
    .replace(/\b(U\.S|U\.K|e\.g|i\.e|etc|No|Inc|Ltd)\./g, "$1\u0001")
    .split(/\n+|(?<=[.!?;])\s+(?=[A-Z0-9(“"•-])|(?<=;)\s+(?=(?:or|and) \()/)
    .map((s) => s.replace(/\u0001/g, ".").replace(/^[\s•*\-–]+/, "").trim())
    .filter((s) => s.length > 3);
}

const num = (s) => Number(s);
// Judges, staff and sponsors are named in "not eligible" sentences on nearly every page; they are not the entrant.
const STAFF = /\b(judges?|mentors?|employees?|immediate famil\w*|household)\b/i;
// A sentence is only about staff when it shuts them out. "Open to employees of X" is a requirement of the entrant.
const BARRED = /\b(not (?:be )?(?:eligible|open|permitted)|ineligible|may not|cannot|excluded?|excluding)\b/i;
const REQUIRED = /\b(open (?:only )?to|only open to|must be|you are eligible|eligible individuals)\b/i;
const EMPLOYER = /\b(?:open (?:only )?to|only open to|must be|eligible (?:individuals|participants)\b)[^.]{0,300}\bemployees? of\b/i;
const PUBLIC_SERVANTS = /\bemployees?\b[^.]{0,200}\bgovernment\b[^.]{0,250}\b(?:ineligible|not eligible)/i;
const MINOR = /\b(?:if you are|participants?|entrants?|those)\s+(?:who are\s+)?under (?:the age of )?(\d{2})\b[^.]{0,200}\b(?:consent|permission)\b/i;

function ageRule(s) {
  let m;
  if ((m = s.match(/\b(?:aged?s?|between(?: the ages of)?)\s+(1\d|2\d)\s*(?:to|-|–|and)\s*([1-9]\d)\b/i))) return { min: num(m[1]), max: num(m[2]) };
  if ((m = s.match(/\b(?:at least|minimum(?: age)?(?: of)?|over the age of)\s+(?:age\s+)?(1\d|2\d)\b(?!\s*(?:%|percent|words|characters|hours|days))/i))) return { min: num(m[1]) };
  if ((m = s.match(/\b(1\d|2\d)\s*(?:\+|years(?: of age)?(?: or| and)? (?:older|over|above)|(?:or|and) (?:older|above|over)\b)/i))) return { min: num(m[1]) };
  if ((m = s.match(/\bages?\s+(1\d|2\d)\s*(?:\+|and (?:up|older|above|over))/i))) return { min: num(m[1]) };
  if (/\bage of majority\b/i.test(s)) return { min: 18 };
  if ((m = s.match(/\b(?:under|younger than)\s+(?:the age of\s+)?(1\d|2\d|3\d)\b(?=.*\b(?:not|only|eligible)\b)/i)) && /\bonly\b/i.test(s)) return { max: num(m[1]) - 1 };
  return null;
}

const STUDENTS = /\b(students? only|only (?:\w+ ){0,3}students?\b|open to (?:all )?(?:current(?:ly)? )?(?:enrolled )?(?:high[- ]school|university|college|undergraduate|graduate)?\s*students?\b|must be (?:a |an )?(?:currently )?(?:enrolled|registered) (?:as a )?student|must be (?:a )?(?:current(?:ly)? )?(?:enrolled )?(?:high[- ]school |university |college |undergraduate |graduate )?students?\b|\ba student (?:currently )?enrolled (?:at|in)\b)/i;
const SCHOOL_ONLY = /\b(?:must be (?:a )?(?:current )?high[- ]school student|high[- ]school students? only|only (?:open to )?high[- ]school students?|open (?:only )?to high[- ]school students?(?! and))/i;
const EXCLUDES = /\b(not (?:a )?(?:legal )?(?:residents?|citizens?)|not eligible|ineligible|not open to|excluded?|excluding|may not (?:enter|participate)|cannot (?:enter|participate)|void (?:in|where)|not permitted|prohibited from (?:entering|participating)|sanction(?:ed|s)|embargo)/i;
const ONLY_FROM = /\b(?:only (?:open|available) to|open only to|restricted to|limited to|exclusively (?:open )?(?:to|for)|must (?:be )?(?:a )?(?:legal )?(?:residents?|citizens?|reside|be located|be based)\b)/i;
const SHUTS = /\b(not (?:a )?(?:legal )?(?:residents?|citizens?)|not (?:open|eligible|permitted)|ineligible|prohibit\w*|sanction\w*|embargo\w*|void\b|restricted part)/i;
const MUST_LIVE = /(?:\b(?:open to|must be|you are|participants? (?:must be|are)|individuals who are|eligible (?:to|if))\b[^.]{0,300}\b(?:residents?|citizens?|reside)\b|\bresidents? of one or more of the following\b)/i;
const RESIDENCE = /\b(residents?|citizens?|reside|residing|domiciled)\b/i;
const ORGS = /\b(individuals only|companies[^.]{0,40}(?:excluded|not (?:eligible|permitted))|(?:organi[sz]ations|corporations)[^.]{0,40}(?:may not|not eligible|excluded))/i;
const WINDOW = /\b((?:must|shall|need to) be (?:substantially |entirely |newly )?(?:built|created|developed|started)[^.]{0,40}\b(?:during|after|within)|built during|created during|new projects only|pre-?existing (?:projects?|work|code)|create a new [^.]{0,40}\b(?:app|application|project)\b)/i;
const FEE = /\b(?:(?:entry|registration|application|participation) fee|(?:pay|submit) (?:a )?(?:stake|deposit)|stak(?:e|ing) (?:is )?(?:being )?(?:required|returned)|refundable (?:stake|deposit))\b/i;
const NO_FEE = /\b(no (?:entry |registration |participation )?fee|free (?:to enter|to participate|of charge)|no purchase)/i;
const TEAM = /\b(?:no (?:fewer|less) than (?=[^.]{0,20}\b(?:members?|participants?|people)\b)|teams?:? (?:of|consists? of|may (?:have|include|consist of)|can (?:have|include)|must (?:have|consist of)|are limited to))[^.]{0,30}?\b(\d{1,2}|one|two|three|four|five|six)\b(?:\s*(?:to|-|–)\s*(\d{1,2}|two|three|four|five|six))?/i;
const IN_PERSON = /\b(must (?:attend|be present)|(?:created|built|developed) on[- ]site|judges attending the event|in[- ]person (?:attendance|only|finals?|final round|round|ceremony)|attending [^.]{0,40}\bin[- ]person|on[- ]site (?:attendance|participation))\b/i;
const IP = /\b((?:assigns?|transfers?) (?:all |the )?(?:right|title|copyright|intellectual property|ownership)|becomes? the (?:sole )?property of|ownership of (?:the )?(?:submission|winning)[^.]{0,30}\b(?:transfers?|passes|belongs to))/i;

const AI_BAN = /\b(?:ChatGPT|generative AI|AI[- ](?:generated|assisted|tools?|coding))\b[^.]{0,100}\b(?:not (?:allowed|permitted|accepted)|prohibited|banned|disqualif\w*)/i;

// A heading starts with a capital; a wrapped line that happens to begin "eligibility" is not one.
const HEADING = /^[ \t\f]*(?:#+[ \t]*|\*+[ \t]*)?(?:(\d{1,2})(?:\.\d{1,2})?[.)]?[ \t]*)?(?:PARTICIPANT |Participant )?(?:ELIGIBILITY\b|Eligibility\b|WHO (?:CAN|MAY) (?:ENTER|PARTICIPATE|JOIN)|Who (?:can|may) (?:enter|participate|join)|ELIGIBLE (?:PARTICIPANTS|ENTRANTS|INDIVIDUALS)|Eligible (?:[Pp]articipants|[Ee]ntrants|[Ii]ndividuals))/gm;
const SIGNS = /\b(age|years|resident|citizen|student|employee|individual|team|eligible)\b/gi;

export function eligibilitySection(text) {
  const t = String(text).replace(/\r/g, "");
  let best = "", score = 0;
  for (const m of t.matchAll(HEADING)) {
    let block = t.slice(m.index, m.index + 5000);
    // Stop at the next top-level numbered heading after this one.
    const own = Number(m[1]) || 0;
    const next = [...block.matchAll(/\n[ \t]*(\d{1,2})[.)][ \t]+[A-Z][A-Z a-z&-]{3,40}/g)].find((n) => own && Number(n[1]) === own + 1);
    if (next) block = block.slice(0, next.index);
    const points = (block.match(SIGNS) || []).length;
    if (points > score) [best, score] = [block.trim(), points];
  }
  return score >= 2 ? best : "";
}

export const isEnglish = (text) => (String(text).match(/\b(the|and|of|to|be)\b/gi) || []).length * 250 >= String(text).length;

export function analyzeRules(text, profile = {}) {
  const found = [];
  const add = (kind, label, sentence, effect, why) => {
    // Three sentences per kind are enough to show the rule; long pages repeat themselves.
    const same = found.filter((f) => f.kind === kind);
    if (same.length < 3 && !same.some((f) => f.sentence === sentence)) found.push({ kind, label, sentence, effect, why });
  };
  const { age, isStudent, country } = profile;

  for (const s of sentences(text)) {
    const staff = STAFF.test(s) && BARRED.test(s) && !REQUIRED.test(s);
    const minor = s.match(MINOR);
    if (minor) add("age", "Under " + minor[1], s, Number.isInteger(age) && age >= num(minor[1]) ? "fine" : "check", `Under ${minor[1]} needs a guardian to agree.`);
    if (PUBLIC_SERVANTS.test(s)) add("job", "Employer", s, "check", "Government employees are shut out.");
    else if (!staff && EMPLOYER.test(s)) add("job", "Employer", s, "check", "Only people who work at a named organisation.");
    const a = !staff && !minor && ageRule(s);
    if (a) {
      const range = a.min && a.max ? `ages ${a.min} to ${a.max}` : a.min ? `${a.min} or older` : `${a.max} or younger`;
      const out = Number.isInteger(age) && ((a.min && age < a.min) || (a.max && age > a.max));
      add("age", "Age", s, out ? "blocks" : Number.isInteger(age) ? "fine" : "check", `It asks for ${range}.`);
    }
    if (!staff && SCHOOL_ONLY.test(s)) {
      const out = isStudent === false || (Number.isInteger(age) && age > 19);
      add("student", "High school only", s, out ? "blocks" : "check", "It is for high school students.");
    } else if (!staff && STUDENTS.test(s)) {
      add("student", "Students", s, isStudent === false ? "blocks" : isStudent ? "fine" : "check", "It is for students.");
    }
    const named = COUNTRIES.filter((c) => has(s, c));
    if (named.length && !staff) {
      // Brackets hold exceptions inside a list ("Canada (except Quebec)"), so they do not decide the kind of list.
      const bare = s.replace(/\([^)]*\)/g, " ");
      const listed = COUNTRIES.filter((c) => has(bare, c));
      const mine = named.includes(country);
      // "Must be residents of X and not ineligible" is a list you must be on: whichever phrase comes first decides.
      const at = (re) => { const i = bare.search(re); return i < 0 ? Infinity : i; };
      if (at(SHUTS) < at(MUST_LIVE)) {
        // A sanctions or export clause that names your country is for you to read, not a flat no.
        const legal = /\b(sanction|embargo|export|restricted part)/i.test(s);
        add("country", "Country", s, !country || (mine && legal) ? "check" : mine ? "blocks" : "fine", `It names ${named.join(", ")} as shut out or restricted.`);
      } else if (listed.length && (ONLY_FROM.test(bare) || MUST_LIVE.test(bare))) {
        add("country", "Country", s, !country ? "check" : listed.includes(country) ? "fine" : "blocks", `Only people from ${new Intl.ListFormat("en", { type: "disjunction" }).format(listed.map((n) => (/^(United|Netherlands|Philippines|Bahamas|Gambia)/.test(n) ? "the " + n : n)))} can ${/\bprizes?\b/i.test(s) ? "win the prize" : "enter"}.`);
      } else if (EXCLUDES.test(s) || /\bexcept\b/i.test(s)) {
        add("country", "Country", s, !country ? "check" : mine ? "blocks" : "fine", `It shuts out ${named.join(", ")}.`);
      } else if (RESIDENCE.test(s) && /\b(eligib\w*|open to|may enter|participants? must|entrants? must)\b/i.test(s)) {
        add("country", "Country", s, "check", "It says something about where you live.");
      }
    }
    if (ORGS.test(s)) add("org", "Companies", s, "fine", "Enter as a person, not as a company.");
    if (WINDOW.test(s)) add("window", "Build window", s, "check", "Work made before the contest may not count.");
    const t = s.match(TEAM) || s.match(/\b(\d{1,2}) to (\d{1,2}) [^.]{0,60}\bteams?\b/i);
    if (t) add("team", "Team size", s, "fine", `Team size: ${t[2] ? `${t[1]} to ${t[2]}` : t[1]}.`);
    if (FEE.test(s) && !NO_FEE.test(s)) add("fee", "Fee", s, "check", "It mentions a fee.");
    if (IN_PERSON.test(s)) add("venue", "Attendance", s, "check", "You may have to be there in person.");
    if (AI_BAN.test(s)) add("ai", "AI tools", s, "check", "It restricts the use of AI tools.");
    if (IP.test(s)) add("ip", "Ownership", s, "check", "It may take ownership of your work.");
  }

  const count = (effect) => found.filter((f) => f.effect === effect).length;
  const verdict = count("blocks") ? "blocked" : count("check") ? "check" : "clear";
  const order = { blocks: 0, check: 1, fine: 2 };
  found.sort((x, y) => order[x.effect] - order[y.effect]);
  return { verdict, found, read: sentences(text).length, section: eligibilitySection(text), english: isEnglish(text) };
}
