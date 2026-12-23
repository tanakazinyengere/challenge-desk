# Challenge Desk

Which hackathons and data competitions can you really enter? Challenge Desk lists open ones by closing date and
answers yes, no or check for you, with the line from the rules it used.

## Why

Deadlines sit on one page and the eligibility rule on another. Some contests are for students only, one is for ages
13 to 18, and some exclude whole countries. You can lose a weekend building for one you were never allowed to enter.

## What it does

- A board sorted by closing date, with days left, prize and your verdict.
- Verdicts come from plain code (`logic.js`), never from a language model. If a rule has not been read, or you have
  not said your age or student status, the answer is "check".
- A shortlist and a calendar file with a reminder three days before each deadline.
- An assistant that runs in your browser on your own model key.

## Open agentic website

- Network: [`challenge_desk.network.json`](challenge_desk.network.json), written in
  [`challenge_desk.hocon`](challenge_desk.hocon): `desk` talks to the visitor and `eligibility_clerk` checks rules.
- Site actions: `search_challenges`, `check_eligibility`, `get_rules`, `set_profile`, `save_challenge`,
  `download_calendar`.
- Other agent sites can call the three reads through `bridge/`, so their agent can ask whether a person qualifies.

## Run it

```shell
node --test "tests/*.test.mjs"
python -m http.server 8080
```

## What it does not do

The entries were read by hand on 23 December 2026 and cover eight contests. Organisers change rules, so the linked
page is the authority. It does not register you or submit anything, and it is not affiliated with any organiser.

## Credits

`runtime/`, `bridge/action-bridge.html` and the assistant mount in `site.js` come from the agentify-website skill in
[cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web) (Apache 2.0, see
`runtime/LICENSE.txt`). The board, rules, data, actions, bridge reads and agent network were written on 23 December
2026 with Claude Code as the coding tool.
