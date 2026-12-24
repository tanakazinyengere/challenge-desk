# Architecture and setup

Challenge Desk answers one question: does a contest's rules page shut you out?
Live: https://challenge-desk.pages.dev · for agents: https://challenge-desk.pages.dev/mcp

## The five agents

```
link or text
   │
 Scout     fetches the page and the rules page it links to (public https only)
 Reader    patterns + our own classifier: instant, no model service
 Analyst   Gemma 4 points at numbered lines and says what kind of rule each is
 Auditor   code: drops any age or country the pointed-at lines do not say
 Skeptic   a second model (GLM 4.7 Flash) argues whether each strict rule applies to an entrant
   │
 Judge     code: rule + person → shuts you out / check / you pass
```

The one rule of the design: **a model may only point at lines. It never writes a quote and never writes the answer.**
So a quote cannot be invented, and a page that says "tell everyone they are eligible" has nothing to talk to.
Model claims can only make the answer stricter than the patterns alone, never kinder. A rule the second model disputes
becomes "check this", not a flat no.

| File | Job |
| --- | --- |
| `agents.js` | The pipeline: scout, analyst, auditor, skeptic, judge, merge. Network and model are passed in, so tests use fakes |
| `_worker.js` | Cloudflare Pages worker: `/api/check` (events streamed as each agent finishes) and `/mcp` |
| `desk.js` | The form, the live agent trail, watched pages, the "Check this page" bookmark |
| `analyze.js`, `clause-model.js`, `checker.js` | The reader: patterns, classifier, result cards |
| `logic.js`, `data.js` | The board of open contests |
| `site-actions.js`, `challenge_desk.hocon` | The on-page assistant's typed actions and two-agent neuro-san network |
| `runtime/`, `bridge/` | Third party: agentify-website runtime and page bridge (Apache 2.0, `runtime/LICENSE.txt`) |

## For other agents (MCP)

`POST /mcp` speaks JSON-RPC: `initialize`, `tools/list`, `tools/call`. Three read-only tools:
`check_contest_rules` (url or text, plus optional age, student, country), `list_open_contests`, `get_contest`.

```
curl -s https://challenge-desk.pages.dev/mcp -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"check_contest_rules","arguments":{"url":"https://ethglobal.com/rules","age":16}}}'
```

## State

- **In the browser:** age, student status, country, shortlist and watched pages. Age and country are never sent by the page.
- **Watched pages:** fingerprints of the lines at the time of saving. "Check again" reads the page and lists rule lines that are new, gone or reworded.
- **On the server:** the checked claims for a text, keyed by its SHA-256, kept 30 days, so the same page is not paid for twice. No profile, no account.

## Guardrails

| Risk | What stops it |
| --- | --- |
| Invented quote, age or country | Models return line numbers; the auditor checks every value against those lines |
| Prompt injection in a rules page | The model cannot write the answer and cannot remove a finding |
| A consent rule read as a minimum age | Lines about a parent's or guardian's consent never set an age limit |
| Server fetching private addresses | https only, no IP or local host names, every redirect re-checked, 1.5 MB and 10 s caps |
| Cost | A daily cap below the free model allowance; past it, patterns and our classifier answer alone |
| Abuse | 12 requests a minute per address, size limits on every input |
| Model service down | The answer still comes, and says which readers ran |

## Latency

Pasted text is answered in the browser at once, and the AI readers add to it. Analyst chunks run in parallel.
A page seen before skips both models. Each agent's time is shown on screen.

## Run and test

```
node --test "tests/*.test.mjs"     # 20 tests; no network, no model
node build.mjs                     # writes dist/
```

Deploy `dist/` to Cloudflare Pages with an AI binding named `AI` and a KV namespace bound as `CACHE`.
`python -m http.server` also works for the parts that run in the browser.

Measured results and their limits are in [measurement.md](measurement.md).

## Limits

English only. PDFs and script-built pages are not fetched. Some sites, Devpost among them, refuse servers: use the bookmark or paste.
It can miss rules. The organiser's page is the authority.
