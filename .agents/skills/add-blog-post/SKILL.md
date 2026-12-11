---
name: add-blog-post
description: >-
  Walk an author through adding a blog post to openlakehouse.io: where it comes
  from, title and subtitle, slug and category, publish date, authors (creating
  profiles and headshots for new ones), series, tags, body, figures and other
  files, thumbnail, and description, then hand off to finalize-blog-post. Use
  when the user says "new blog post", "add a post", "write a blog", runs
  /add-blog-post, or wants to publish, republish, or cross-post an article.
  Substack URLs go through import-substack-post first.
---

# Add a blog post

A post is `src/content/posts/<category>/<slug>/index.mdx`, and **everything it
uses lives in that folder**: `thumbnail.jpg`, figures, and downloads.
[`src/content/content.ts`](../../../src/content/content.ts) reads the
frontmatter, and `bun run blog:check` enforces the rules this skill follows.

Ask one decision at a time with the question tool (AskUserQuestion or
AskQuestion), with concrete options and a recommended default. Skip anything the
user has already told you. Never invent facts about an author or the content;
ask.

## Workflow

```
- [ ] 1. Where the post comes from
- [ ] 2. Title, subtitle, slug, category
- [ ] 3. Branch
- [ ] 4. Date, status, surface
- [ ] 5. Authors (new-author sub-flow)
- [ ] 6. Series
- [ ] 7. Tags
- [ ] 8. Write index.mdx
- [ ] 9. Body
- [ ] 10. Figures and other files
- [ ] 11. Thumbnail
- [ ] 12. Description
- [ ] 13. Run finalize-blog-post
```

### 1. Where the post comes from

| Choice | What changes |
| --- | --- |
| **Original**, written for openlakehouse.io | Nothing extra. |
| **Substack** article | Stop here and follow `import-substack-post`. It ends by running `finalize-blog-post`. |
| **Republished verbatim** from another site | Add `originalUrl` and `originalPublisher`, a visible note at the top linking the original and crediting the author, and keep the prose verbatim. See "Republished content attribution" in `AGENTS.md`. |
| **Adapted** from another site | Add `originalPublisher` only (keeps the local canonical) and a visible credit with a link. |
| **Link-out card**: listed on the blog, lives elsewhere | Add `externalUrl` and no body. It still needs a thumbnail and a description. |

Only state a reuse license after checking the source's license.

### 2. Title, subtitle, slug, category

- **Title**: keep the author's wording and capitalization.
- **Subtitle** (optional): one sentence shown under the title on the post page.
  It is not the description (step 12), though the two can match.
- **Slug**: offer a short slug (three to six words, e.g. `iceberg-1-12-field-guide`)
  and the fully slugified title: lowercase ASCII, words joined by `-`, no
  punctuation. It must not already exist in the category.
- **Category**: one of the folders in `src/content/posts/` (`ls src/content/posts`).
  A new category adds a filter to the blog index, so only create one when the
  author asks; its label comes from the folder name (`unity-catalog` → "Unity
  Catalog", see `formatCategory`).

### 3. Branch

Follow `.agents/rules/branching-rule.mdc`: offer `feat/<slug>` or a name of the
user's choice, and create it before the first file change.

### 4. Date, status, surface

- **date**: the publish date, `YYYY-MM-DD` in UTC. Default to today. The site
  does not schedule posts: a post goes live when it merges, showing this date.
- **status**: `published` (default), `preview` (reachable by its URL but not
  listed or indexed, for review), or `draft` (hidden everywhere).
- **include**: `[blog]`. Getting-started guides use `[learn]` with
  `kind: getting-started`; other kinds are `deep-dive`, `concept`, `tutorial`.

### 5. Authors

List existing authors with
`grep -H '^name:' src/content/authors/*.mdx` and match by name. For each author
without a profile, run the sub-flow:

1. **Name** as they want it shown. **Slug**: kebab-case of the name
   (`jane-doe`); confirm it.
2. **Role** (optional), e.g. `Delta Lake Maintainer` or `Data Engineer at Acme`.
3. **Links** (optional), as handles, not URLs: `linkedin` is the part after
   `linkedin.com/in/`, `github` the username (or `org/repo` for a project),
   `twitter` the X handle without `@`.
4. **Headshot** (optional): a local file or a URL. Download a URL into a new
   empty folder (`mktemp -d`), then run
   `python3 scripts/blog/images.py avatar <image> <slug>`, which writes a
   400×400 `public/authors/<slug>.jpg`. For a team or project author, a GitHub
   avatar URL (`https://avatars.githubusercontent.com/u/<id>?s=200&v=4`) also works.
5. **Bio**: one to three sentences in the third person. Offer to draft it from
   what the author tells you, then confirm it.

```mdx
---
name: Jane Doe
role: Data Engineer at Acme
avatar: /authors/jane-doe.jpg
linkedin: janedoe
github: janedoe
---

Jane builds streaming pipelines on Apache Spark and Delta Lake at Acme.
```

Write it to `src/content/authors/<slug>.mdx`, including only the fields the
author gave.

### 6. Series

Ask: **"Is this part of a series?"** List the series that exist with
`ls src/content/series` and their posts with
`grep -H -E '^series(Part)?:' src/content/posts/*/*/index.mdx`.

- **No**: skip.
- **An existing series**: set `series: <slug>` and `seriesPart:` to the next
  number. If the post belongs earlier in the run, ask before renumbering
  published posts.
- **A new series**: ask for its title and a one-sentence description, pick a
  slug, and write `src/content/series/<slug>.mdx`:

  ```mdx
  ---
  title: An Idiot's Guide
  description: Plain-language walkthroughs of one Spark feature at a time.
  ---
  ```

  If earlier posts belong in it, offer to add `series` and `seriesPart` to them
  too.

The post page shows "Part 2 of 3", links every part, and adds Previous and
Next once a series has two published parts. Parts are ordered by `seriesPart`.

### 7. Tags

Three to six, lowercase and hyphenated. Reuse existing tags; list them by use
with:

```bash
grep -h '^tags:' src/content/posts/*/*/index.mdx | sed 's/^tags: *\[//; s/\] *$//' \
  | tr ',' '\n' | sed 's/^ *//; s/ *$//' | grep -v '^$' | sort | uniq -c | sort -rn
```

### 8. Write index.mdx

Quote any value containing a colon. Leave out the lines that don't apply.

```mdx
---
title: "The Title"
subtitle: "One sentence under the title."
date: 2026-12-10
authors: [jane-doe]
excerpt: "TODO: description (step 12)"
tags: [apache-spark, streaming]
include: [blog]
kind: post
status: published
series: idiots-guide
seriesPart: 3
originalUrl: https://example.substack.com/p/the-post
originalPublisher: Example Newsletter
externalUrl: https://example.org/the-post
---
```

### 9. Body

Ask how the content arrives:

- **Paste it** in the chat.
- **A file**: Markdown or MDX path. For a Google Doc or Word file, ask for a
  Markdown export.
- **Later**: leave `TODO: write the post` as the body; finalize-blog-post
  fails until it's replaced.

Make it valid MDX without changing the wording:

- Sections start at `##`; the layout renders the title as the page's `#`.
- Fenced code blocks get a language (`python`, `sql`, `bash`, `text`).
- Escape `{`, `}`, and `<` in prose (`\{`, `&lt;`), because MDX reads them as
  code and tags.
- Mermaid diagrams go in a ```` ```mermaid ```` fence. Available components:
  `Figure`, `Callout`, `Steps`/`Step`, `Tabs`/`Tab`, `YouTubeEmbed`,
  `PromptBlock`, `Mermaid` (see `src/components/MdxProvider.tsx`).

The spelling and grammar pass happens in finalize-blog-post.

### 10. Figures and other files

Ask: **"Do you have images, diagrams, or files for this post?"** Offer the
easiest way to hand them over:

- **Drop them in the post folder** (`src/content/posts/<category>/<slug>/`)
  and say when they're there.
- **Give paths or URLs.** Download URLs into a new empty folder
  (`mktemp -d`) with `curl -L`, never into the repo directly.
- **Paste them in the chat.** If the image arrives as a file path, use it;
  otherwise ask the user to save it into the post folder.

For each image, run

```bash
python3 scripts/blog/images.py figure <image> src/content/posts/<category>/<slug> --name <what-it-shows>
```

It names the file in kebab-case, scales it down to 1600px wide, and prints the
import and the `<Figure>` to paste: imports go with the others under the
frontmatter, the figure where it belongs in the text. Ask for **alt text**
(what the image shows, for screen readers) and an optional caption; offer to
draft the alt text after looking at the image. A screenshot of code or of a
table becomes a code block or a Markdown table instead.

Other files (PDF, notebook, dataset sample) go in the same folder and are
imported with `?url`, because a plain relative link doesn't survive the build:

```mdx
import paper from "./paper.pdf?url";

<a href={paper}>Read the paper (PDF)</a>
```

Keep files to a few MB; larger data belongs in a repository that the post links to.

### 11. Thumbnail

Read "Blog thumbnails" in `docs/brand-guidelines.md`. In short: 1600×900 JPEG,
under 400 KB, nothing important near the edges, no text in illustrations. The
house style is a pixel-art scene; the title card is the fallback.

Offer:

- **Use an image the author has**: run
  `python3 scripts/blog/images.py thumbnail <image> <post-dir>` (add
  `--focus 0.3,0.5` when the subject is off-centre). For a republished post this
  is the original cover.
- **Generate pixel art**: fill the prompt template from the guidelines with the
  post's topic and one concrete scene. If you have an image-generation tool,
  generate two or three options; otherwise give the user the filled-in prompt for
  their tool. Then normalize the chosen image with the `thumbnail` command.
- **Title card**: `python3 scripts/blog/images.py title-card <post-dir>`,
  adding `--kicker "<Series title> · Part N"` for a series.

Open the result and show it to the user before moving on.

### 12. Description

`excerpt` is the blog card's blurb, the search-result description, and the
social preview text. Aim for 120–200 characters: one or two plain sentences on
what the reader gets, with no Markdown and no "In this post…".

- **The author writes it**, or
- **Draft it from the body**: offer two or three options and let the author
  pick or edit one. For a republished post, prefer the original's own subtitle
  or description.

If the body isn't written yet, leave the TODO; finalize-blog-post asks again.

### 13. Run finalize-blog-post

Hand off to `finalize-blog-post` with the post's `<category>/<slug>`. It runs
the checker, the spelling and grammar pass, the optional link check, the SEO
files, and the preview.
