# AGENTS.md

Guidance for AI coding agents working in this repository.

## Auto-load rules and skills from `.agents/`

At the start of every session, automatically discover and load the project's
rules and skills from the `.agents/` directory before doing any work:

1. **Rules** — Read every file under `.agents/rules/` (`*.mdc`, `*.md`).
   Each rule's front matter may set `alwaysApply: true`, meaning the rule must
   be followed for all work in this repo. Treat these as binding project
   conventions.
2. **Skills** — Read every `SKILL.md` under `.agents/skills/` (one per
   subdirectory). A skill applies when the current task matches its
   description. When a skill is relevant, read and follow it immediately before
   implementing.

Re-scan `.agents/` whenever the task changes, since new rules or skills may
have been added.

## Reference docs

Longer-form references live under `docs/`. Consult the relevant one before doing
related work:

- [`docs/brand-guidelines.md`](docs/brand-guidelines.md) — the visual identity
  source of truth: color palette (Green primary, Blue accent, Yellow highlight,
  Navy ink), semantic tokens, gradients, logo, favicon, section primitives
  (`src/components/site/`), the style for generated assets, and the blog
  thumbnail standard and house style. Read this before any color, theming,
  branding, new-section, or thumbnail change; use tokens, never hardcoded hex.
- [`docs/reference-architectures.md`](docs/reference-architectures.md): the
  `/reference-architectures` section: content rules (public repos only,
  pinned versions, cited numbers), how to add an architecture, and the
  build-time prerender that makes pages readable without JavaScript.

## Republished content attribution

When a post republishes another site's content:

- Add `originalUrl` and `originalPublisher` to the MDX frontmatter.
- Include a visible note linking to the original article and credit the named
  author, community, or publisher exactly as the source does.
- For a verbatim republication, use `originalUrl` as the cross-domain
  `<link rel="canonical">` and add it to the Article JSON-LD as `isBasedOn` or
  `citation`. If this metadata is not wired into the content and SEO types yet,
  implement that support rather than emitting a local canonical.
- For substantially original or adapted coverage, retain the local canonical
  and cite the source visibly instead.
- Preserve direct source links, and only state a reuse license after verifying
  the source's content license.

### Current contents

- `.agents/rules/branching-rule.mdc` — always create a `feat/*`/`fix/*`/etc.
  branch before changes; never commit directly to `main`.
- `.agents/rules/bun-clean-lock-rule.mdc` — before opening a PR, strip registry
  proxy URLs from `bun.lock` and `package-lock.json`
  (`bun run strip-lock-proxy` / `:check`); never commit host-specific
  resolution fields.
- `.agents/rules/lockfile-sync-rule.mdc` — any dependency change updates
  `bun.lock` and `package-lock.json` (used by Vercel) in the same commit.
- `.agents/skills/rebuild-seo-artifacts/SKILL.md` — regenerate `sitemap.xml`,
  `llms.txt`, and `llms-full.txt` from `src/content` for SEO/GEO/AEO.
- `.agents/skills/add-blog-post/SKILL.md` — walk an author through a new
  post: source, title, slug, date, authors (new profiles and headshots),
  series, tags, body, colocated figures and files, thumbnail, and description.
- `.agents/skills/finalize-blog-post/SKILL.md` — get a post ready to merge:
  checker (`bun run blog:check`), thumbnail, description, spelling and grammar
  pass, link check (`bun run blog:links`), SEO files, and preview.
- `.agents/skills/import-substack-post/SKILL.md` — republish a Substack
  article as an MDX blog post with its images and original-source
  attribution, then finalize it.
- `.agents/skills/podcast-episode/SKILL.md` — turn a This Week in Open
  Lakehouse transcript into an episode: normalize it (speaker layout, correct
  project and people names via `bun run podcast:transcript`), write the title
  and description in the show's house style, and build the `/podcast` episode
  page (transcript file and write-up).
- `.agents/skills/update-lockfiles/SKILL.md` — update both lockfiles after a
  dependency change, strip proxy URLs, and verify the npm install Vercel runs.

### Adding new guidance

- Put always-on conventions in `.agents/rules/<name>.mdc`.
- Put task-specific, on-demand capabilities in
  `.agents/skills/<skill-name>/SKILL.md`.
