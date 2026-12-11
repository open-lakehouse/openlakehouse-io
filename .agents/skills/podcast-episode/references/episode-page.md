# The episode write-up (`src/content/podcast/writeups/<slug>.mdx`)

The write-up is the main body of `/podcast/<slug>`. The page renders the
`TWIOL #N: <title>` heading, the byline, and the YouTube embed above it; Listen,
Show notes, and Transcript come below it. So the write-up has no `#` heading, no
video, and no copy of the show notes. Episodes 1–10 all have one; read the most
recent two before writing a new one.

The show notes say what was covered. The write-up says what it means, with a
link to the primary source for every claim.

## Frontmatter

```mdx
---
title: "Every Engine Wants to Be a Server Now"
date: 2026-10-28
authors: [lisa-cao]
excerpt: "This Week in Open Lakehouse, episode 7: DuckDB 2.0 turns into a server with Quack, Spark proposes an ADBC data source and external lookup joins, Comet votes to leave DataFusion, Arrow patches a KMS URL leak, and OpenCode 2.0 becomes a background service."
tags: [podcast, duckdb, spark, iceberg, arrow, datafusion, airflow]
---
```

- **title**: the week's argument, not a list. Eight to twelve words in Title Case:
  "Staying on an Old Version Got More Expensive This Week", "Guarantees Belong
  in the Layer That Can Enforce Them". It's shown on the podcast index and in
  `llms.txt`, next to the episode title, so it shouldn't repeat it. Quote it.
- **date**: the episode's publish date (`YYYY-MM-DD`), the same day as the feed's
  `pubDate`.
- **authors**: the host who writes it, `lisa-cao` or `scott-haines`. Ask.
- **excerpt**: 240–300 characters, quoted. It's the page's meta description
  and the episode card's blurb. Start it `This Week in Open Lakehouse, episode
  N: ` (a special: `This Week in Open Lakehouse AI special: `), then four to six
  concrete items with versions, as one sentence.
- **tags**: `podcast` first, then five or six projects, reusing existing tags.
  List them with
  `grep -h '^tags:' src/content/podcast/writeups/*.mdx | tr ',' '\n' | sort | uniq -c`.

## Body

1. **Opening paragraph**, in the author's first person: "This is my write-up of
   episode N of This Week in Open Lakehouse, the weekly show <co-host> and I
   host on open source data engineering news." Add one human detail from the
   recording, then point down the page: "the video is above, and the audio,
   show notes and full transcript are further down this page."
2. **The cold open**, retold in a paragraph, leading into the theme.
3. **The thesis**, as one bold paragraph: the single sentence the rest of the
   piece supports.
4. **`## The week at a glance`**: a table with the columns Project, What
   happened, and Status. Every "What happened" cell links its primary source.
   Use only these statuses: Released, RC vote, Vote open, Vote passed, Heading to
   a vote, Proposed, Discussion, Draft, Merged, Announced, Running.
5. **Three to five `##` topic sections**, grouped by theme rather than by
   project. Each says what changed, why it matters, and what each host said
   about it. Add a comparison table when two things are easy to confuse (e.g.
   datafusion-distributed vs. Ballista).
6. **`## Everything else we covered`**: a short paragraph per smaller item.
7. **A closing `##` section** on the sign-off topic that ties back to the
   thesis.

Aim for 2,000–3,000 words (the first ten run 1,700–3,000).

## Rules

- **Primary sources only**: the project's mailing list archive
  (`lists.apache.org/thread/…`), GitHub releases, PRs, or issues, JIRA, and
  official release notes and docs. Find the thread or release the hosts were
  reading. **Never invent a URL.** If you can't find a source, leave the item
  unlinked and list it in the hand-off.
- **Correct the record.** If a host misspoke (a version, a vote status, who
  wrote a proposal, or something that changed after recording), say so plainly:
  "One correction to what we said: …", "The vote passed a few days after we
  recorded." Never edit the transcript to match.
- **Attribute, don't invent.** Paraphrase what the co-host said ("Scott's point
  was…") and keep their position as they gave it. Don't add opinions or facts
  the recording doesn't support.
- **Names** follow `project-names.md`. Mention the Apache name on first use.
- **MDX**: escape `{`, `}`, and `<` in prose (`\{`, `&lt;`). Put identifiers in
  backticks (`write`, `CREATE OR REPLACE`). Use `##` sections only. Tables are
  GFM.
- **No** YouTube embed, audio player, show-notes copy, or transcript excerpts
  longer than a sentence. The page already renders all of them.

## After writing

```bash
bun run sync:podcast    # indexes writeups.json; pulls the episode once it's in the feed
bun run build           # compiles every write-up's MDX and prerenders the episode pages
```

Then run the `rebuild-seo-artifacts` skill and preview `/podcast/<slug>` with
`bun run dev`. In the hand-off, list the items you couldn't link and the
corrections you made to what the hosts said.
