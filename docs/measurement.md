# How well it finds the rules

Measured on 23 and 24 December 2026.

## With the AI readers (what the site does now)

The same 8 held-out pages and 26 rules, run through the live `/api/check`:

| Reader | Rules found | Pages with the right "shuts you out" answer |
| --- | --- | --- |
| Patterns + our classifier | 22 of 26 | |
| AI analyst and auditor alone | 26 of 26 | |
| Everything together | **26 of 26** | **8 of 8** |

On the 7 development pages the prompt was tried on first: 25 of 25 rules (23 of 25 without AI), 7 of 7 answers.

Read this too: the 8 pages had been read by Claude Code when it labelled them on 23 December, so they are held out from the
prompt and the code, not from the builder. This counts rules found (recall). The readers also surface some lines that are
not strictly entry conditions, and that was not counted. Model output varies a little between runs; two runs both gave 26 of 26.

## The two readers that run in the browser (23 December)

## Result

On 8 rules pages that neither the patterns nor the model had been built from, there were 26 rules deciding who may enter.

| Reader | Rules found |
| --- | --- |
| Patterns only | 12 of 26 |
| Trained model only | 20 of 26 |
| Both together (what the site does) | 22 of 26 |

The four misses:

- a university FAQ saying who counts as a student;
- "physically at the venue";
- a residency rule written as "domiciled in Australia, New Zealand and The Pacific Islands";
- "limited to undergraduate students".

The third one matters: a reader outside those countries would not be told. This is why the site never says "you can enter".

## Read this before trusting the number

- 26 rules on 8 pages is a small test.
- The pages were labelled by Claude Code reading each one, not by a lawyer.
- The test pages had been read, and the patterns scored on them, before the model was trained. The model was not trained on them,
  its threshold was chosen on the training pages only, and one heading word that had come from a test page was removed before the final run.
- English only.

## The model

Logistic regression over the words of a line, its place under a heading and the line that opens its list. Trained on
149 rule lines among 4,525 lines from 26 pages. Leaving one training page out at a time, it found 81% of rule lines,
and 57% of its picks were rule lines. It is one JSON file and runs in the browser.

## Pages

Training: dev.to/page/official-hackathon-rules, herox.com/NEARMetaBUILD/guidelines, four contest rules published as Google Docs,
developerweek.com/NYC/hackathon, ethglobal.com/rules, developers.google.com/community/gdsc-solution-challenge/terms,
builder.io/hackathon/rules, clickhouse.com/clickathon/terms-and-conditions.md, liquid.ai/hackathons/terms.md, two Hackster contests,
opensearch.org/official-rules, and the official rules PDFs of NVIDIA and Vercel, Snapdragon at MIT, Midnight Buenos Aires, Databricks,
Algorand, Snowflake Korea, Colosseum, IBM SkillsBuild, CrunchLabs, Streamlit and Snowflake with Capgemini.

Test: Engineering for Change AI Pilot (PDF), nad-fun.gitbook.io hackathon rules, IFTSA student hackathon (PDF),
hackathon.cornell.edu/terms-conditions, an internet freedom hackathon regulation (Google Docs), UCC SDG hackathon guidelines (PDF),
hack-eng.sydney.edu.au, huntsman.usu.edu/hackusu/faq.php.
