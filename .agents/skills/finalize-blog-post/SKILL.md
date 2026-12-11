---
name: finalize-blog-post
description: >-
  Get an openlakehouse.io blog post ready to merge: run the post checker, make or
  fix the thumbnail, write the description if it's missing, fix figures and
  frontmatter, do a spelling and grammar pass, optionally check every link,
  then regenerate the SEO files and preview the page. Use after add-blog-post or
  import-substack-post, or when the user runs /finalize-blog-post or
  /check-blog-post, or asks to check, proofread, link-check, or finish a post.
---

# Finalize a blog post

Two scripts do the mechanical checks; this skill fixes what they find and does
the parts that need judgment. Ask with the question tool (AskUserQuestion or
AskQuestion) before any change to the author's content.

```bash
bun run blog:check <category>/<slug>    # frontmatter, authors, series, thumbnail, figures, TODOs
bun run blog:links <category>/<slug>    # every link; --offline skips other sites
```

Both accept a post folder, its `index.mdx`, or `<category>/<slug>`, print
`--json` on request, and exit 1 on errors or broken links.

## Workflow

```
- [ ] 1. Find the post
- [ ] 2. Run the checker
- [ ] 3. Thumbnail
- [ ] 4. Description
- [ ] 5. Fix the remaining findings
- [ ] 6. Spelling and grammar pass
- [ ] 7. Link check (optional)
- [ ] 8. Series
- [ ] 9. SEO files, build, preview
- [ ] 10. Hand-off
```

### 1. Find the post

Use the post from the conversation. Otherwise look for new or changed post
folders with `git status --short src/content/posts` and confirm with the user.

### 2. Run the checker

Run `bun run blog:check <category>/<slug>` and summarize the result for the
user: errors (must fix before merging), warnings (should fix), and notes. Work
through them in the order below, then run it again until there are no errors.

### 3. Thumbnail

Standard ("Blog thumbnails" in `docs/brand-guidelines.md`): `thumbnail.jpg`,
1600×900, under 400 KB, nothing important near the edges, no text in
illustrations. The house style is a pixel-art scene; the title card is the
fallback.

- **No thumbnail**: offer to make one from the post: generate pixel art with
  the guidelines' prompt template, filled in from the post's topic and one
  concrete scene (with an image tool if you have one, otherwise give the
  user the prompt), use an image they have, or make the title card:
  `python3 scripts/blog/images.py title-card <post-dir>`, adding
  `--kicker "<Series title> · Part N"` for a series.
- **Wrong shape, size, or format**: offer to normalize it:
  `python3 scripts/blog/images.py thumbnail <post-dir>/thumbnail.<ext> <post-dir>`.
  Look at the image first. If the subject isn't centred, pass `--focus X,Y` (0–1)
  so the crop keeps it. If it has baked-in text that the crop would cut, say so,
  and offer the title card instead.

Open the result and show it to the user before moving on.

### 4. Description

When `excerpt` is missing, a TODO, or outside 80–200 characters, ask:

- **Write my own**: take their text, then check its length.
- **Draft it for me**: read the post and offer two or three options of
  120–200 characters. Use one or two plain sentences on what the reader gets or
  learns, with the key terms a searcher would use, no Markdown, and no
  "In this post…". For a republished post, prefer the original's own subtitle or
  description.

Write the chosen text to `excerpt:`, quoted.

### 5. Fix the remaining findings

- **Fix directly**, then tell the user what changed: misspelled frontmatter
  keys, tag format, `author:` to `authors: [...]`, a `#` heading to `##`, an
  import path that's off by a typo.
- **Ask first**:
  - TODOs in the body.
  - Unused files in the folder: use them or delete them?
  - Figures without alt text: offer to draft the alt text after looking at the
    image.
  - Markdown or hotlinked images: download them next to the post with
    `python3 scripts/blog/images.py figure`, then switch to `<Figure>`.
  - Missing author profiles or series: create them with the sub-flows in
    `add-blog-post` (steps 5 and 6).
  - A republished post without its visible attribution note.

### 6. Spelling and grammar pass

Read the title, subtitle, excerpt, alt text, captions, and body. Skip
frontmatter keys, code blocks, inline code, URLs, and quotations.

- **Original posts**: fix spelling, typos, doubled words, missing or extra
  spaces, broken punctuation, subject–verb agreement, and the spelling of project
  names as each project writes it: Apache Spark, PySpark, Spark Connect, Delta
  Lake, Apache Iceberg, Apache Hudi, Unity Catalog, MLflow, DuckDB, Polars,
  Apache Arrow, Apache Flink, Apache Airflow, Databricks. Don't rewrite
  sentences, change the voice or tone, restructure, or add or remove content.
  Apply the fixes, then list them (`recieve` → `receive`).
- **Anything bigger**: list it as a suggestion and don't apply it. That covers an
  unclear sentence, inconsistent terms, a claim that looks wrong, or a heading
  that doesn't match its section.
- **Republished verbatim (`originalUrl`)**: change nothing. List what you found
  so the author can fix the original.

### 7. Link check (optional)

Ask: **"Check the links?"**

- **All links**: `bun run blog:links <category>/<slug>` (needs network).
- **Only links on this site**: add `--offline`. This checks internal routes,
  posts, authors, files in `public/`, `vercel.json` redirects, `#anchors`
  against the post's headings, and files next to the post.
- **Skip**.

Then, for each kind of result:

- **✖ Broken**: ask for the right URL or whether to remove the link.
- **↪ Redirected**: offer to update the link to where it now lands, which is
  worth doing for a permanent move.
- **? Unverified**: the site blocks automated checks (often LinkedIn, X, or
  Medium) or returned a server error. List these for the user to open by hand.

### 8. Series

When the post has `series`:

- The checker has confirmed the series exists and that the part number is free.
- Check the order: the parts listed by
  `grep -H -E '^series(Part)?:' src/content/posts/*/*/index.mdx`, with their
  dates. Ask if anything looks out of order.
- The box with Previous and Next appears once two parts are published. If this
  is part 1, tell the user the navigation shows up when part 2 merges.
- Offer, without insisting, a one-line pointer near the top of the post to the
  previous part, for readers arriving from search.

### 9. SEO files, build, preview

Run the `rebuild-seo-artifacts` skill (`bunx tsx scripts/generate-seo.ts`). For
a `published` post, the diff should show:

- `llms.txt` gains a line for the post.
- `llms-full.txt` gains its text, except for a link-out entry.
- `sitemap.xml` gains its URL, except for a republication (`originalUrl`) or a
  link-out entry.

`preview` and `draft` posts appear in none of these files.

When the user wants to see the page, build and preview:

```bash
bun install --frozen-lockfile   # only if node_modules is missing
bun run build
./node_modules/.bin/vite preview --port 4179 --strictPort --host 127.0.0.1
```

Run the preview unsandboxed and from the repo root. Otherwise it fails on
`uv_interface_addresses`, or serves an empty folder if the shell `cd`'d
elsewhere. Screenshot it with headless Chrome:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new \
  --hide-scrollbars --virtual-time-budget=6000 --window-size=1280,15000 \
  --screenshot=/tmp/post.png http://127.0.0.1:4179/blog/<category>/<slug>
```

Check the title, subtitle, authors, date, cover, figures, code blocks, the
series box, and the post's card on `/blog`. Headless Chrome won't lay out
narrower than about 500px, so a 390px screenshot looks clipped on every page.
`bun run build` reruns the SEO generator; if you built with scratch content, run
`git checkout -- public/` afterwards.

### 10. Hand-off

Run `bun run blog:check` once more: there should be no errors left. Tell the
user what you changed and what still needs their decision. Offer to commit and
open the PR, following `.agents/rules/`: a `feat/*` branch, and
`bun run strip-lock-proxy:check` if a lockfile changed. In the PR description,
mention the thumbnail source, and for a republication, link the original.
