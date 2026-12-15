// Pure helpers behind the blog authoring scripts (check-post.ts, check-links.ts).
// No filesystem or network access here, so src/test/blog-tools.test.ts can
// exercise them with fixtures. The rules mirror how src/content/content.ts reads
// posts and what the add-blog-post / finalize-blog-post skills promise.

export type Level = "error" | "warn" | "info";
export type Finding = { level: Level; code: string; message: string; fix?: string; line?: number };

// ---------------------------------------------------------------- images

export type ImageInfo = { format: "png" | "jpeg" | "webp" | "gif"; width: number; height: number };

/** Read width and height from PNG, JPEG, WebP, or GIF bytes without decoding. */
export function imageSize(b: Uint8Array): ImageInfo | undefined {
  const u16be = (i: number) => (b[i] << 8) | b[i + 1];
  const u16le = (i: number) => b[i] | (b[i + 1] << 8);
  const u24le = (i: number) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);
  const u32be = (i: number) => ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
  const ascii = (i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n));

  if (b.length > 24 && ascii(1, 3) === "PNG") return { format: "png", width: u32be(16), height: u32be(20) };
  if (b.length > 10 && ascii(0, 3) === "GIF") return { format: "gif", width: u16le(6), height: u16le(8) };
  if (b.length > 30 && ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") {
    const chunk = ascii(12, 4);
    if (chunk === "VP8X") return { format: "webp", width: u24le(24) + 1, height: u24le(27) + 1 };
    if (chunk === "VP8 ") return { format: "webp", width: u16le(26) & 0x3fff, height: u16le(28) & 0x3fff };
    if (chunk === "VP8L") {
      const bits = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24);
      return { format: "webp", width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
    return undefined;
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) return undefined;
      const marker = b[i + 1];
      // SOF0-SOF15, excluding DHT (C4), JPG (C8) and DAC (CC), carry the size.
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { format: "jpeg", width: u16be(i + 7), height: u16be(i + 5) };
      }
      i += 2 + u16be(i + 2);
    }
  }
  return undefined;
}

/** The thumbnail standard (docs/brand-guidelines.md, "Blog thumbnails"). */
export const THUMBNAIL = { width: 1600, height: 900, maxKB: 400 } as const;

export function checkThumbnail(name: string, bytes: Uint8Array): Finding[] {
  const out: Finding[] = [];
  const info = imageSize(bytes);
  const kb = Math.round(bytes.length / 1024);
  const fix = "python3 scripts/blog/images.py thumbnail <image> <post-dir>";
  if (!info && /\.avif$/i.test(name)) {
    return [{ level: "warn", code: "thumbnail-format", message: `${name} is AVIF; the standard is a 1600×900 JPEG, which every social network renders as a preview.`, fix }];
  }
  if (!info) return [{ level: "error", code: "thumbnail-unreadable", message: `${name} is not a PNG, JPEG, WebP, or GIF image.` }];
  const ratio = info.width / info.height;
  if (info.format !== "jpeg") {
    out.push({ level: "warn", code: "thumbnail-format", message: `${name} is ${info.format.toUpperCase()}; the standard is JPEG, which every social network renders as a preview.`, fix });
  }
  if (Math.abs(ratio - 16 / 9) > 0.03) {
    out.push({ level: "warn", code: "thumbnail-shape", message: `${name} is ${info.width}×${info.height} (${ratio.toFixed(2)}:1), not 16:9, so cards and social previews crop it unevenly.`, fix });
  } else if (info.width < THUMBNAIL.width) {
    out.push({ level: "warn", code: "thumbnail-small", message: `${name} is ${info.width}×${info.height}; the standard is ${THUMBNAIL.width}×${THUMBNAIL.height}, so it looks soft on high-density screens.`, fix });
  }
  if (kb > THUMBNAIL.maxKB) {
    out.push({ level: "warn", code: "thumbnail-heavy", message: `${name} is ${kb} KB; keep it under ${THUMBNAIL.maxKB} KB.`, fix });
  }
  if (!out.length) out.push({ level: "info", code: "thumbnail-ok", message: `${name}: ${info.width}×${info.height} ${info.format.toUpperCase()}, ${kb} KB.` });
  return out;
}

// ---------------------------------------------------------------- MDX body

/** Blank out fenced code blocks (keeping line numbers) so links and TODOs inside them are ignored. */
export function maskCode(body: string): string {
  const lines = body.split("\n");
  let fence: string | undefined;
  return lines
    .map((line) => {
      const m = line.match(/^\s*(`{3,}|~{3,})/);
      if (fence) {
        if (m && m[1][0] === fence[0] && m[1].length >= fence.length) fence = undefined;
        return "";
      }
      if (m) {
        fence = m[1];
        return "";
      }
      return line.replace(/(`+)[^`]*?\1/g, (s) => " ".repeat(s.length));
    })
    .join("\n");
}

export type Link = { url: string; line: number };

/** Every link target in an MDX body: markdown links and images, autolinks, href/src attributes, and bare URLs. */
export function extractLinks(body: string): Link[] {
  const text = maskCode(body);
  const found: Link[] = [];
  // Spans already read as links, so the bare-URL pass doesn't count them twice.
  const taken: [number, number][] = [];
  const add = (url: string, index: number, end: number) => {
    taken.push([index, end]);
    const clean = url.trim().replace(/^<|>$/g, "");
    if (clean) found.push({ url: clean, line: text.slice(0, index).split("\n").length });
  };

  // [text](url "title") and ![alt](url): scan to the matching paren so URLs with parens survive.
  for (const m of text.matchAll(/\]\(/g)) {
    let depth = 1;
    let i = m.index! + 2;
    const start = i;
    while (i < text.length && depth > 0 && text[i] !== "\n") {
      if (text[i] === "(") depth++;
      else if (text[i] === ")") depth--;
      i++;
    }
    if (depth === 0) add(text.slice(start, i - 1).split(/\s+"/)[0], m.index!, i);
  }
  for (const m of text.matchAll(/^\s*\[[^\]]+\]:\s*(\S+)/gm)) add(m[1], m.index!, m.index! + m[0].length);
  for (const m of text.matchAll(/<(https?:\/\/[^>\s]+)>/g)) add(m[1], m.index!, m.index! + m[0].length);
  for (const m of text.matchAll(/\b(?:href|src)=["']([^"']+)["']/g)) add(m[1], m.index!, m.index! + m[0].length);

  for (const m of text.matchAll(/https?:\/\/[^\s<>"'`)\]]+/g)) {
    if (taken.some(([a, b]) => m.index! >= a && m.index! < b)) continue;
    add(m[0].replace(/[.,;:!?]+$/, ""), m.index!, m.index! + m[0].length);
  }

  const unique = new Map<string, Link>();
  for (const l of found) if (!unique.has(l.url)) unique.set(l.url, l);
  return [...unique.values()].sort((a, b) => a.line - b.line);
}

/** `## Heading` lines outside code, for anchor checks. */
export const headings = (body: string) =>
  maskCode(body)
    .split("\n")
    .map((l) => l.match(/^#{1,6}\s+(.+?)\s*#*\s*$/)?.[1])
    .filter((h): h is string => Boolean(h));

export type LinkKind = "external" | "internal" | "anchor" | "relative" | "skip";

const SKIP_HOSTS = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|example\.(com|org|net))$|\.(local|test|example|internal)$/i;
const SITE_HOSTS = /^(www\.)?openlakehouse\.io$/i;

/** How a link is checked: on the network, against site routes, against this post's headings, or not at all. */
export function classifyLink(url: string): { kind: LinkKind; path?: string; reason?: string } {
  if (url.startsWith("#")) return { kind: "anchor" };
  if (/^(mailto|tel|data|javascript):/i.test(url)) return { kind: "skip", reason: "not a web link" };
  if (url.startsWith("{")) return { kind: "skip", reason: "JSX expression" };
  if (url.startsWith("/")) return { kind: "internal", path: url };
  if (/^https?:\/\//i.test(url)) {
    let u: URL;
    try {
      u = new URL(url);
    } catch {
      return { kind: "external" };
    }
    if (SKIP_HOSTS.test(u.hostname)) return { kind: "skip", reason: "placeholder or local host" };
    if (SITE_HOSTS.test(u.hostname)) return { kind: "internal", path: u.pathname + u.search + u.hash };
    return { kind: "external" };
  }
  return { kind: "relative", path: url };
}

/** Match a site path (no query or hash) against route patterns like `/blog/:category/:slug`. */
export function matchRoute(path: string, routes: string[]): { route: string; params: Record<string, string> } | undefined {
  const decode = (s: string) => {
    try {
      return decodeURIComponent(s);
    } catch {
      return s;
    }
  };
  const parts = path.replace(/\/+$/, "").split("/").filter(Boolean).map(decode);
  for (const route of routes) {
    if (route === "*") continue;
    const segs = route.split("/").filter(Boolean);
    if (segs.length !== parts.length) continue;
    const params: Record<string, string> = {};
    const fits = segs.every((s, i) => {
      if (!s.startsWith(":")) return s === parts[i];
      params[s.slice(1)] = parts[i];
      return true;
    });
    if (fits) return { route, params };
  }
  return undefined;
}

// ---------------------------------------------------------------- frontmatter + post

export const KNOWN_KEYS = new Set([
  "title", "subtitle", "date", "authors", "author", "excerpt", "tags", "include", "kind", "status",
  "readingTime", "video", "originalUrl", "originalPublisher", "externalUrl", "flowDiagram", "series",
  "seriesPart", "thumbnail",
]);
const KINDS = ["post", "getting-started", "deep-dive", "concept", "tutorial"];
const STATUSES = ["published", "preview", "draft"];
const SURFACES = ["blog", "learn"];
export const EXCERPT = { min: 80, max: 200 } as const;
const THUMB_FILE = /^thumbnail\.(png|jpe?g|webp|avif)$/i;
const IMAGE_FILE = /\.(png|jpe?g|webp|avif|gif|svg)$/i;

export type PostInput = {
  /** Parsed frontmatter (gray-matter `data`). */
  data: Record<string, unknown>;
  /** MDX body without frontmatter. */
  body: string;
  /** File names in the post folder. */
  files: string[];
  /** Bytes of each file, looked up lazily (thumbnails and figures). */
  readFile: (name: string) => Uint8Array;
  /** Author slugs that have src/content/authors/<slug>.mdx. */
  authors: Set<string>;
  /** Series slugs that have src/content/series/<slug>.mdx. */
  series: Set<string>;
  /** Other posts' series memberships, to catch duplicate part numbers. */
  otherParts: { id: string; series: string; part?: number }[];
  /** YYYY-MM-DD for "is this dated in the future". */
  today: string;
};

const dateString = (v: unknown) =>
  v instanceof Date ? v.toISOString().slice(0, 10) : typeof v === "string" ? v.trim() : undefined;

/** Every check `finalize-blog-post` runs on one post, as findings. */
export function checkPost(p: PostInput): Finding[] {
  const out: Finding[] = [];
  const d = p.data;
  const push = (level: Level, code: string, message: string, fix?: string, line?: number) =>
    out.push({ level, code, message, fix, line });
  const linkOut = typeof d.externalUrl === "string" && d.externalUrl.length > 0;
  const masked = maskCode(p.body);

  for (const key of Object.keys(d)) {
    if (!KNOWN_KEYS.has(key)) push("warn", "frontmatter-unknown", `Unknown frontmatter key "${key}"; the site ignores it.`, "Check the spelling against add-blog-post's template.");
  }

  // Title, subtitle, date
  if (typeof d.title !== "string" || !d.title.trim()) push("error", "title-missing", "No title.");
  if (d.subtitle !== undefined && typeof d.subtitle !== "string") push("error", "subtitle-type", "subtitle must be a string.");
  const date = dateString(d.date);
  if (!date) push("error", "date-missing", "No date; the post would show today's date on every build.", "date: YYYY-MM-DD");
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) push("error", "date-format", `date "${date}" is not YYYY-MM-DD.`);
  else if (date > p.today && (d.status ?? "published") === "published") {
    push("info", "date-future", `Dated ${date}, which is in the future. The site doesn't schedule posts: it goes live when this merges.`);
  }

  // Authors
  const authors = Array.isArray(d.authors) ? d.authors.map(String) : typeof d.author === "string" ? [d.author] : [];
  if (d.author !== undefined && d.authors === undefined) push("warn", "author-legacy", "Use authors: [slug] instead of author: slug.");
  if (!authors.length) push("error", "authors-missing", "No authors.", "authors: [your-slug]");
  for (const a of authors) {
    if (!p.authors.has(a)) push("error", "author-unknown", `Author "${a}" has no profile.`, `Create src/content/authors/${a}.mdx (add-blog-post, "New author").`);
  }

  // Description
  const excerpt = typeof d.excerpt === "string" ? d.excerpt.trim() : "";
  if (!excerpt) push("error", "excerpt-missing", "No excerpt (the description shown on cards, in search results, and in social previews).", "Write one, or let finalize-blog-post draft it from the body.");
  else if (/\bTODO\b/.test(excerpt)) push("error", "excerpt-todo", "The excerpt is still a TODO.");
  else if (excerpt.length < EXCERPT.min || excerpt.length > EXCERPT.max) {
    push("warn", "excerpt-length", `The excerpt is ${excerpt.length} characters; aim for ${EXCERPT.min}–${EXCERPT.max}. Search results cut it off at about 160.`);
  }

  // Tags, surface, kind, status
  if (!Array.isArray(d.tags) || !d.tags.length) push("warn", "tags-missing", "No tags; related-post suggestions lean on them.");
  else {
    for (const t of d.tags.map(String)) {
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(t)) push("warn", "tag-format", `Tag "${t}" should be lowercase and hyphenated.`);
    }
  }
  if (!Array.isArray(d.include) || !d.include.length) push("warn", "include-missing", "No include; the post defaults to the blog.", "include: [blog]");
  else for (const s of d.include.map(String)) if (!SURFACES.includes(s)) push("error", "include-value", `include "${s}" must be blog or learn.`);
  if (d.kind !== undefined && !KINDS.includes(String(d.kind))) push("error", "kind-value", `kind "${d.kind}" must be one of ${KINDS.join(", ")}.`);
  if (d.status !== undefined && !STATUSES.includes(String(d.status))) push("error", "status-value", `status "${d.status}" must be one of ${STATUSES.join(", ")}.`);
  if (d.status === "draft") push("info", "status-draft", "status: draft hides the post everywhere, including its own URL.");
  if (d.status === "preview") push("info", "status-preview", "status: preview is reachable by URL only and not indexed; switch to published to list it.");

  // Series
  if (d.series !== undefined) {
    const s = String(d.series);
    if (!p.series.has(s)) push("error", "series-unknown", `Series "${s}" isn't registered.`, `Create src/content/series/${s}.mdx with a title and description.`);
    if (!Number.isInteger(d.seriesPart) || (d.seriesPart as number) < 1) {
      push("error", "series-part", "A post in a series needs seriesPart: 1, 2, 3… to set its place.");
    } else {
      const clash = p.otherParts.find((o) => o.series === s && o.part === d.seriesPart);
      if (clash) push("error", "series-part-taken", `Part ${d.seriesPart} of "${s}" is already ${clash.id}.`);
    }
  } else if (d.seriesPart !== undefined) push("warn", "series-part-orphan", "seriesPart is set but series isn't.");

  // Attribution (AGENTS.md, "Republished content attribution")
  if (typeof d.originalUrl === "string") {
    if (!d.originalPublisher) push("error", "attribution-publisher", "originalUrl is set but originalPublisher isn't.");
    if (!linkOut && !p.body.includes(d.originalUrl)) {
      push("error", "attribution-note", "A republished post needs a visible note in the body that links to originalUrl and credits the author.");
    }
  }

  // Body
  if (linkOut) {
    if (masked.trim()) push("warn", "linkout-body", "Link-out entries (externalUrl) never render their body; it can be removed.");
  } else if (!masked.replace(/^import .*$/gm, "").trim()) {
    push("error", "body-empty", "The post has no body yet.");
  }
  masked.split("\n").forEach((line, i) => {
    // TODO: … and TODO(import) are placeholders; prose about a TODO (e.g. "the source's TODO says") is not.
    if (/\bTODO\s*[(:]/.test(line)) push("error", "todo", `TODO left in the body: "${line.trim().slice(0, 80)}"`, undefined, i + 1);
    // Drafting placeholders: [TK], [VERIFY: …], [AUTHOR: …] (content to come, a claim to check, the author's call).
    for (const m of line.matchAll(/\[(TK|VERIFY|AUTHOR)\b[^\]]*\]/g)) {
      push("error", "placeholder", `Placeholder left in the body: "${m[0].slice(0, 90)}${m[0].length > 90 ? "…" : ""}"`, undefined, i + 1);
    }
    if (/^#\s+\S/.test(line)) push("warn", "heading-h1", "The layout renders the title as the page's h1; start sections at ##.", undefined, i + 1);
  });

  // Thumbnail
  const thumbs = p.files.filter((f) => THUMB_FILE.test(f));
  if (typeof d.thumbnail === "string" && /^https?:\/\//i.test(d.thumbnail)) {
    push("error", "thumbnail-remote", "thumbnail points at another site; download it next to the post as thumbnail.jpg.");
  }
  if (!thumbs.length && typeof d.thumbnail !== "string") {
    push(linkOut ? "error" : "warn", "thumbnail-missing", "No thumbnail.jpg next to the post, so its card shows a generic category image, or nothing.", "finalize-blog-post can make one.");
  } else if (thumbs.length > 1) {
    push("error", "thumbnail-many", `Several thumbnails (${thumbs.join(", ")}); the site picks one at random. Keep one.`);
  } else if (thumbs.length === 1) {
    out.push(...checkThumbnail(thumbs[0], p.readFile(thumbs[0])));
  }

  // Figures and other colocated files
  const imported = new Map<string, number>();
  // Default imports of colocated files; downloads use Vite's ?url suffix (import pdf from "./paper.pdf?url").
  [...p.body.matchAll(/^import\s+\w+\s+from\s+["']\.\/([^"'?]+)(?:\?[^"']*)?["'];?\s*$/gm)].forEach((m) => {
    imported.set(m[1], p.body.slice(0, m.index).split("\n").length);
  });
  for (const [file, line] of imported) {
    if (!p.files.includes(file)) push("error", "import-missing", `Imports ./${file}, which isn't in the post folder.`, undefined, line);
    else if (IMAGE_FILE.test(file) && p.readFile(file).length > 1024 * 1024) {
      push("warn", "figure-heavy", `${file} is over 1 MB.`, `python3 scripts/blog/images.py figure ${file} <post-dir> --force`, line);
    }
  }
  const lineOf = (index: number) => masked.slice(0, index).split("\n").length;
  for (const m of masked.matchAll(/!\[[^\]]*\]\(([^)\s]+)[^)]*\)/g)) {
    const src = m[1];
    if (/^https?:\/\//i.test(src)) push("warn", "image-remote", `Image hotlinked from another site: ${src}`, "Download it next to the post and use <Figure>.", lineOf(m.index!));
    else push("error", "image-markdown", `Markdown image ${src} won't resolve in MDX; import it and use <Figure>.`, undefined, lineOf(m.index!));
  }
  // A tag runs to the first ">" outside quotes and braces, so alt="a -> b" stays whole.
  for (const m of masked.matchAll(/<(?:Figure|img)\b(?:[^>"'{]|"[^"]*"|'[^']*'|\{[^}]*\})*>/g)) {
    const tag = m[0];
    // alt="…", alt='…', or a JSX expression such as alt={"…with \"quotes\"…"} or alt={caption}.
    const alt = tag.match(/\balt=(?:"([^"]*)"|'([^']*)'|\{([^}]*)\})/);
    const altText = alt
      ? (alt[1] ?? alt[2] ?? (alt[3] ?? "").trim().replace(/^(["'`])([\s\S]*)\1$/, "$2"))
      : undefined;
    if (altText === undefined || !altText.trim() || /TODO/.test(altText)) {
      push("error", "figure-alt", "An image has no alt text; describe what it shows for screen readers.", undefined, lineOf(m.index!));
    }
    const remote = tag.match(/\bsrc=["'](https?:\/\/[^"']+)["']/);
    if (remote) push("warn", "image-remote", `Image hotlinked from another site: ${remote[1]}`, "Download it next to the post.", lineOf(m.index!));
  }
  for (const f of p.files) {
    if (f === "index.mdx" || THUMB_FILE.test(f) || f.startsWith(".") || imported.has(f)) continue;
    if (!p.body.includes(f)) push("warn", "file-unused", `${f} is in the post folder but nothing uses it.`, "Add a <Figure> for it or delete it.");
  }

  return out;
}

export const countByLevel = (findings: Finding[]) => ({
  error: findings.filter((f) => f.level === "error").length,
  warn: findings.filter((f) => f.level === "warn").length,
});
