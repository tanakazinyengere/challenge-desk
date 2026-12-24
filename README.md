# Challenge Desk

Drop a contest link, or paste its rules, and see each line that can shut you out, quoted from the page.
It also lists open hackathons and data competitions by closing date, with a verdict for you.
Live: https://challenge-desk.pages.dev · MCP for other agents: https://challenge-desk.pages.dev/mcp

## Why

The deadline is on the front page. The rule that shuts you out is somewhere else: students only, ages 13 to 18, or a
list of countries, sometimes under "Prizes". You can lose a weekend building for a contest you could never win.

## What it does

- **Five agents, shown as they work.** Scout fetches the rules, Reader runs our patterns and classifier, Analyst (an AI) points at
  rule lines, Auditor strikes out what those lines do not say, Skeptic (a second AI) argues back. Plain code gives the answer.
- **Models point, they never write.** No invented quotes, and a page cannot talk the answer round.
- **Measured.** 26 of 26 entry rules on 8 held-out pages, against 22 without AI and 12 with patterns alone:
  [`docs/measurement.md`](docs/measurement.md). How it is built: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).
- **Watch a page** and see which rule lines changed since you saved it.
- **It never says "you can enter"** about a checked page, only that it found nothing that blocks you.
- **A board** of contests read by hand, sorted by closing date, with a shortlist and a calendar file.
- **An assistant** that runs in your browser on your own model key.

## Open agentic website

- Network: [`challenge_desk.network.json`](challenge_desk.network.json), written in
  [`challenge_desk.hocon`](challenge_desk.hocon): `desk` talks to the visitor and `eligibility_clerk` checks rules.
- Site actions: `search_challenges`, `check_eligibility`, `check_rules_text`, `get_rules`, `set_profile`, `save_challenge`,
  `download_calendar`.
- Other agent sites can call the three reads through `bridge/`, so their agent can ask whether a person qualifies.

## Run it

```shell
node --test "tests/*.test.mjs"
node build.mjs            # dist/ is what gets deployed (Cloudflare Pages, AI binding `AI`, KV binding `CACHE`)
```

## What it does not do

The readers take English only and can miss a rule. PDFs, script-built pages and sites that refuse servers need pasting. The board was read by hand on 23 December 2026 and covers eight contests. Organisers change rules, so the linked
page is the authority. It does not register you or submit anything, and it is not affiliated with any organiser.

## Credits

`runtime/`, `bridge/action-bridge.html` and the assistant mount in `site.js` come from the agentify-website skill in
[cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web) (Apache 2.0, see
`runtime/LICENSE.txt`). The agents, checker, classifier, board, rules, data, actions, bridge reads and agent network were written on 23 and 24 December
2026 with Claude Code as the coding tool. The AI readers are Gemma 4 and GLM 4.7 Flash on Cloudflare Workers AI.
The agent network is written for neuro-san. The page layout follows split-screen patterns seen on 21st.dev; no component
code was copied.
