---
name: podcast-episode
description: >-
  Turn a "This Week in Open Lakehouse" (TWIOL) recording transcript into a
  publishable episode. Normalizes the transcript (speaker layout, correct open
  source project and people names), writes the episode title and description
  (show notes) in the show's house style, and can build the episode page on
  openlakehouse.io under /podcast (the transcript file plus a write-up MDX). Use
  when the user shares a podcast or TWIOL transcript, asks for an episode title,
  description, or show notes, wants a transcript cleaned up or names fixed, or
  wants a new /podcast episode page or write-up.
---

# Podcast episode from a transcript

How an episode reaches the site:

```
Riverside (title, description, audio, transcript)
  → RSS feed → scripts/fetch-podcast.ts (runs in predev/prebuild)
  → src/content/podcast/episodes.json        one entry per episode; slug = slugify(title), pinned by GUID
  → /podcast/<slug>  (src/pages/podcast/EpisodePage.tsx)
       YouTube embed        src/content/podcast/youtube.json        (hand-maintained)
       write-up             src/content/podcast/writeups/<slug>.mdx (the main body)
       Show notes           the feed description
       Transcript           src/content/podcast/transcripts/<slug>.txt
```

The **title and description are entered in Riverside**, not in this repo: the
site reads them from the feed. The repo holds the transcript, the write-up, and
the name corrections (`src/content/podcast/transcript-corrections.json`), which
`fetch-podcast.ts` applies to every transcript on every build.

The stages build on each other. Stages 1 and 2 answer "here's a transcript, give
me a title and description". Stage 3 reuses their output for the episode page.

```
- [ ] 1. Normalize the transcript
- [ ] 2. Title and description
- [ ] 3. Episode page (when asked): transcript file, write-up, sync, SEO, preview
```

Ask with the question tool (AskUserQuestion or AskQuestion) when a choice is
the user's: the title, an unverifiable name, the write-up's author. Never invent
a fact, version, vote result, name, or URL. When the transcript is unclear and
you can't check a primary source, say so instead of guessing.

## 1. Normalize the transcript

The input is usually Riverside's TXT export: a `Lisa Cao (00:01.939)` line, then
that speaker's paragraphs. The site's own layout (`Lisa Cao: text`) also works.
If the transcript is pasted into the chat, save it to a file in a new empty
folder (`mktemp -d`), not in the repo.

1. **Convert and apply the known corrections:**

   ```bash
   bun run podcast:transcript <transcript.txt> --out <tmpdir>/normalized.txt
   ```

   The report lists the detected format, the speakers (turns, words), the last
   timestamp (roughly the episode length), and every correction that fired.

2. **Check the speakers.** Hosts are labeled `Lisa Cao` and `Scott Haines`.
   Rename anything else with `--speaker "Old=New"` (repeatable), e.g.
   `--speaker "speaker-0=Lisa Cao"` or `--speaker "Guest 1=Melanie Warrick"`.
   Work out who is who from the content: who greets whom, who says "my
   co-host". Ask the user when it's unclear.

3. **Read the whole normalized transcript** and look for names the table
   doesn't fix yet: projects, people, companies, products, specs, proposal IDs.
   [references/project-names.md](references/project-names.md) has the canonical
   spellings and the known traps. For each mishearing:
   - **Confident of the fix**: add a rule to `transcript-corrections.json`. Don't
     hand-edit the transcript, because the next sync would put the error back
     in older files. The rules are described below.
   - **Not confident** (an unfamiliar person, project, or proposal): check a
     primary source if you have web access (the project's dev list archive,
     GitHub, release notes). Otherwise leave it as transcribed and list it for
     the user as unverified.
   - **Not a name**: leave it. Fillers, false starts, grammar, and misheard
     ordinary words stay; the page labels the transcript "Machine-generated;
     may contain errors".

4. **Re-run step 1** until the report stops changing. Then apply the new rules
   to the committed transcripts and review the diff. Every rule applies to every
   episode on every build, so a bad rule corrupts old transcripts too.

   ```bash
   bun run podcast:transcript --all
   git diff --word-diff src/content/podcast/transcripts
   npx vitest run src/test/podcast-transcript.test.ts
   ```

### Writing a correction rule

Each entry is `[regex, replacement]`. It's matched case-insensitively inside
`\b…\b`, and the replacement is a fixed string (no `$1`). Rules run **top to
bottom**.

- **Broad patterns** only when the misheard form never means anything else on
  this show: `["colymer", "Columnar"]`, `["cweed ?fs|cwdfs", "SeaweedFS"]`.
- **Anchor ambiguous ones** with lookarounds: `["(?<=kept using )cloud", "Claude"]`,
  `["open ai(?= (?:spec|compatible))", "OpenAI"]`.
- **Casing rules** (`["parquet(?![ -]java)", "Parquet"]`) are fine for a project
  name that's also an English word, but only after grepping every transcript
  shows each lowercase use means the project.
- **Protect narrower forms**: put `parquet[ -]java → parquet-java` before the
  general Parquet rule, and exclude `delta-rs` from the Delta rule.
- Before adding a rule, grep all transcripts for the pattern and read the
  matches:

  ```bash
  grep -inoE ".{0,40}\b<pattern>\b.{0,30}" src/content/podcast/transcripts/*.txt <tmpdir>/normalized.txt
  ```

## 2. Title and description

Read [references/house-style.md](references/house-style.md) first. It has the
rules and the reference episodes.

1. **Outline the episode** from the normalized transcript, in order. Note the
   cold open, the "quick hits", each news segment, and the sign-off. For each
   news item, record: project, version or proposal ID, what changed, its status
   (released, RC, vote open, vote passed, proposal, discussion), and who said
   what.
2. **Fix numbers and statuses.** Transcripts garble versions ("fifty-six zero
   zero", "the 112 release", "one thirteen"). Write them dotted (56.0.0, 1.12,
   1.13) and confirm any you're unsure of against a primary source. Don't turn
   "the vote just started" into "passed". If a host misspoke, describe what
   actually happened, or leave the item out.
3. **Draft three title options and one description.** Lead with the strongest
   option. Show each title's slug so the user can see the permanent URL:

   ```bash
   bun run podcast:transcript --title "<title>"    # prints the slug and the title's length
   ```

   The slug keeps about the first 70 characters, so the first two or three
   items should be the ones that identify the episode.
4. **Self-check** before showing them: names match `project-names.md`; every
   bullet is traceable to the transcript; lengths are within the house limits;
   no item is missing that took more than about five minutes of airtime.
5. **Hand off:** the chosen title, the description as Markdown (a paragraph plus
   `-` bullets; Riverside's editor keeps both), the slug, the episode number
   (the feed's latest `<itunes:episode>` + 1; check
   `curl -s https://api.riverside.com/hosting/aeXB70YD.rss | grep -m1 -o '<itunes:episode>[0-9]*'`),
   the normalized transcript path, and any unverified names.

## 3. Episode page

Do this when the user asks for the page or the write-up. It needs the title
**exactly as published in Riverside**, because the slug comes from it.

1. **Branch.** Follow `.agents/rules/branching-rule.mdc`, e.g.
   `feat/podcast-episode-<n>`.
2. **Transcript file:**

   ```bash
   bun run podcast:transcript <transcript.txt> --title "<exact title>" [--speaker …]
   ```

   This writes `src/content/podcast/transcripts/<slug>.txt`. When the file
   exists, the sync keeps it instead of downloading Riverside's uncorrected copy,
   and it still applies new corrections on each build. The report warns if the
   slug is already taken; the sync would then use `<slug>-2`.
3. **Write-up:** `src/content/podcast/writeups/<slug>.mdx`, following
   [references/episode-page.md](references/episode-page.md). Ask which host
   writes it; it's in that host's first person, and `authors` is their slug
   (`lisa-cao`, `scott-haines`).
4. **Sync:** `bun run sync:podcast`. This indexes the write-up into
   `writeups.json` and pulls the episode into `episodes.json` once it's in the
   feed. Until Riverside publishes it, `/podcast/<slug>` is a 404. Once it's
   synced, check that `episodes.json`'s slug matches both filenames. If the
   published title differs from the one you used, rename the transcript and the
   write-up to the synced slug.
5. **YouTube:** when the video is up, add
   `"<slug>": { "id": "<video id>", "uploadDate": "<ISO 8601 with offset>" }` at the top of
   `src/content/podcast/youtube.json`. Ask the user for the URL; never guess an
   ID.
6. **SEO and preview:** run the `rebuild-seo-artifacts` skill (llms.txt and the
   Markdown twins include write-ups and transcripts), then `bun run dev` and
   open `/podcast/<slug>`. Check the write-up renders, the tables fit, and
   the transcript shows speaker names in bold.
7. **Before the PR:** `npx vitest run`, then the lockfile rules in
   `.agents/rules/` (`bun run strip-lock-proxy:check`).
