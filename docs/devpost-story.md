## Inspiration
I'm a student in Zimbabwe and I apply to a lot of competitions. The deadline is on the front page. The rule that shuts you out is usually somewhere else: students only, ages 13 to 18, a list of countries, sometimes under "Prizes". While picking contests in December 2026 I found one closing in four days that was only for teenagers.

## What it does
You paste a contest's rules and give your age, whether you're a student and your country. Challenge Desk quotes each line that decides whether you may enter and marks it: shuts you out, check this, you pass, or read this. It also pulls out the whole eligibility section. What you paste into the checker stays in your browser.

Below that is a board of open hackathons and data competitions, already read, with deadlines and a calendar file. An assistant on the page, and other agent websites, can use the same checker.

## How I built it
It's a static site in plain HTML, CSS and JavaScript on Cloudflare Pages. Two readers work on the pasted text:

- patterns, which can say what a line means for you (your country isn't on the list, you're under the age);
- a small sentence classifier made for this project: logistic regression over the words in a line and where the line sits on the page. It runs in the browser from one JSON file.

The classifier learned from 149 rule lines on 26 real rules pages. I built the project with Claude Code, which wrote the code, labelled the lines and trained the classifier.

The assistant is two agents described in one network file, using the agentify-website skill from Cognizant's agentic-web repository. It runs on the visitor's own model key.

## How well it works
On 8 rules pages that neither reader had been built from, there were 26 rules about who may enter. Patterns alone found 12. The classifier found 20. Together they found 22.

The four misses include a rule limiting a contest to people living in Australia, New Zealand and the Pacific. So for pasted rules the site never tells you that you can enter. It says what it found and shows you the section to read. It is a small test, and the method and page list are in the repository.

## Challenges
The first version used patterns only and looked fine on the pages it was written against. On new pages it caught fewer than half the rules, so I added the classifier.

## What I learned
Test on pages you didn't build from, and publish the misses next to the number.

## What's next
More labelled pages, other languages, and reading a rules page from its link.

## Limits
English only. It can miss rules, and the organiser's page is the authority. The board works without a model key; the assistant needs one.

## Credits
The assistant runtime, the page bridge and the mount code come from the agentify-website skill in cognizant-ai-labs/agentic-web (Apache 2.0). The agent network is written for neuro-san. The page layout follows split-screen patterns seen on 21st.dev; no component code was copied.
