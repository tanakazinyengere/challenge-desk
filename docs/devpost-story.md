# Devpost text (paste-ready)

**Name:** Challenge Desk

**Tagline (under 200 characters):** Paste any contest's rules and see each line that can shut you out, quoted from the page.

**Track (ForgeHacks):** Open Innovation

**Built with:** javascript, html, css, machine-learning, neuro-san, agentic-web, cloudflare-pages, claude-code

**Try it out:** https://challenge-desk.pages.dev and https://github.com/tanakazinyengere/challenge-desk

## Inspiration

I'm a student in Zimbabwe and I apply to a lot of competitions. The deadline is on the front page. The rule that shuts you out is usually somewhere else: students only, ages 13 to 18, a list of countries, sometimes under "Prizes". While picking contests in December 2026 I found one closing in four days that was only for teenagers.

## What it does

You paste a contest's rules and give your age, whether you're a student and your country. Challenge Desk quotes each line that decides whether you may enter and marks it: shuts you out, check this, you pass, or read this. It also pulls out the whole eligibility section. Nothing you paste leaves your browser.

Below that is a board of open hackathons and data competitions, already read, with deadlines and a calendar file. An assistant, and other agent websites, can use the same checker.

## How I built it

It's a static site in plain HTML, CSS and JavaScript on Cloudflare Pages. Two readers work on the pasted text:

- patterns, which can say what a line means for you (your country is not on the list, you are under the age);
- a sentence classifier I trained for this, logistic regression over the words and where the line sits on the page. It runs in the browser from one JSON file.

The classifier learned from 149 rule lines on 26 real rules pages. I used Claude Code to write the code and to label the lines.

## How well it works

I tested on 8 rules pages that neither reader had been built from. They had 26 rules about who may enter. Patterns alone found 12. The classifier found 20. Together they found 22.

It still missed four, including a rule that limits a contest to people living in Australia, New Zealand and the Pacific. So the site never tells you that you can enter. It says what it found and shows you the section to read. It is a small test, and the method and page list are in the repository.

## Challenges

My first version used patterns only and looked fine on the pages I wrote it against. On new pages it caught fewer than half the rules. That result is why the classifier exists.

## What I learned

Test on pages you did not build from. And put the number on the page, including what it misses.

## What's next

More labelled pages, other languages, and reading a rules page from its link.

## Limits

English only. It can miss rules. The organiser's page is the authority. The assistant needs your own model key; everything else works without one.
