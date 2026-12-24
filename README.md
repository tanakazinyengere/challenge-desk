# Challenge Desk

Paste any contest's rules and see each line that can shut you out, quoted from the page.
It also lists open hackathons and data competitions by closing date, with a verdict for you.

## Why

The deadline is on the front page. The rule that shuts you out is somewhere else: students only, ages 13 to 18, or a
list of countries, sometimes under "Prizes". You can lose a weekend building for a contest you could never win.

## What it does

- **Paste the rules.** Patterns (`analyze.js`) say what a line means for your age, student status and country.
  A small model we trained (`clause-model.js`) finds lines the patterns miss. The whole eligibility section is one tap away.
  It all runs in your browser: what you paste is not sent anywhere.
- **Measured.** 22 of 26 entry rules found on 8 pages it had not been built from. Patterns alone found 12.
  Method, misses and limits: [`docs/measurement.md`](docs/measurement.md).
- **It never says "you can enter"** about pasted rules, only that it found nothing it can check that blocks you.
- **A board** of contests read by hand, sorted by closing date, with a shortlist and a calendar file.
- **An assistant** that runs in your browser on your own model key. It uses the same checker.

## Open agentic website

- Network: [`challenge_desk.network.json`](challenge_desk.network.json), written in
  [`challenge_desk.hocon`](challenge_desk.hocon): `desk` talks to the visitor and `eligibility_clerk` checks rules.
- Site actions: `search_challenges`, `check_eligibility`, `check_rules_text`, `get_rules`, `set_profile`, `save_challenge`,
  `download_calendar`.
- Other agent sites can call the three reads through `bridge/`, so their agent can ask whether a person qualifies.

## Run it

```shell
node --test "tests/*.test.mjs"
python -m http.server 8080
```

## What it does not do

The checker reads English only and can miss a rule. The board was read by hand on 23 December 2026 and covers eight contests. Organisers change rules, so the linked
page is the authority. It does not register you or submit anything, and it is not affiliated with any organiser.

## Credits

`runtime/`, `bridge/action-bridge.html` and the assistant mount in `site.js` come from the agentify-website skill in
[cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web) (Apache 2.0, see
`runtime/LICENSE.txt`). The checker, its model, the board, rules, data, actions, bridge reads and agent network were written on 23 December
2026 with Claude Code as the coding tool.
The agent network is written for neuro-san. The page layout follows split-screen patterns seen on 21st.dev; no component
code was copied.
