// Check every link in one blog post.
//
//   bun run blog:links <post-folder | index.mdx | category/slug> [--offline] [--json]
//
// - Other sites: fetched (HEAD, then GET), following redirects.
// - This site: matched against src/AppRoutes.tsx, the content folders, public/,
//   and vercel.json redirects.
// - #anchors: matched against the post's own headings.
// Code blocks and inline code are skipped. Exits 1 when a link is broken.
import { existsSync } from "node:fs";
import { join, relative } from "node:path";
import { classifyLink, extractLinks, headings, matchRoute } from "./lib";
import { POSTS, ROOT, appRoutes, loadPost, registry, vercelRedirects } from "./files";

type Verdict = "ok" | "redirected" | "unverified" | "broken" | "skipped";
type Result = { url: string; line: number; verdict: Verdict; detail: string };

const args = process.argv.slice(2);
const json = args.includes("--json");
const offline = args.includes("--offline");

const post = loadPost(args.find((a) => !a.startsWith("--")));

const routes = appRoutes();
const redirects = vercelRedirects();
const authors = registry("authors");
const postExists = (category: string, slug: string) =>
  existsSync(join(POSTS, category, slug.replace(/\.md$/, ""), "index.mdx")) ||
  existsSync(join(POSTS, category, `${slug.replace(/\.md$/, "")}.mdx`));

// Heading ids come from rehype-slug, which uses github-slugger.
async function headingIds(): Promise<Set<string>> {
  try {
    const { default: Slugger } = await import("github-slugger");
    const slugger = new Slugger();
    return new Set(headings(post.body).map((h) => slugger.slug(h.replace(/[*_`]/g, ""))));
  } catch {
    return new Set();
  }
}

/** A vercel.json `source` as a regex: `/:name*` matches any rest of the path, `:name` one segment. */
const sourcePattern = (source: string) =>
  new RegExp(
    `^${source
      .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
      .replace(/\/:\w+\*/g, "(?:/.*)?")
      .replace(/:\w+/g, "[^/]+")}/?$`,
  );

function checkInternal(path: string): Pick<Result, "verdict" | "detail"> {
  const clean = path.split(/[?#]/)[0] || "/";
  const route = matchRoute(clean.replace(/\.md$/, ""), routes);
  if (route) {
    const { category, slug } = route.params;
    if (route.route === "/blog/:category/:slug" || route.route === "/learn/:category/:slug") {
      return postExists(category, slug) ? { verdict: "ok", detail: "post exists" } : { verdict: "broken", detail: `no post at src/content/posts/${category}/${slug}` };
    }
    if (route.route === "/authors/:slug") {
      return authors.has(route.params.slug) ? { verdict: "ok", detail: "author exists" } : { verdict: "broken", detail: `no author ${route.params.slug}` };
    }
    if (route.route === "/blog/category/:category") {
      return existsSync(join(POSTS, category)) ? { verdict: "ok", detail: "category exists" } : { verdict: "broken", detail: `no category ${category}` };
    }
    return { verdict: "ok", detail: `matches route ${route.route}` };
  }
  if (existsSync(join(ROOT, "public", decodeURIComponent(clean)))) return { verdict: "ok", detail: "file in public/" };
  const redirect = redirects.find((r) => sourcePattern(r.source).test(clean));
  if (redirect) return { verdict: "redirected", detail: `redirects to ${redirect.destination}` };
  return { verdict: "broken", detail: "no route, file, or redirect matches" };
}

const UA = "Mozilla/5.0 (compatible; openlakehouse-link-check/1.0; +https://openlakehouse.io)";

async function checkExternal(url: string): Promise<Pick<Result, "verdict" | "detail">> {
  const attempt = async (method: "HEAD" | "GET") => {
    const res = await fetch(url, { method, redirect: "follow", headers: { "user-agent": UA }, signal: AbortSignal.timeout(15000) });
    await res.body?.cancel();
    return res;
  };
  let res: Response | undefined;
  let error: unknown;
  try {
    res = await attempt("HEAD");
    if (!res.ok && res.status !== 429) res = await attempt("GET");
  } catch (e) {
    error = e;
    try {
      res = await attempt("GET");
    } catch (e2) {
      error = e2;
    }
  }
  if (!res) return { verdict: "broken", detail: `unreachable (${(error as Error)?.cause ?? (error as Error)?.message ?? error})` };
  const s = res.status;
  if (s >= 200 && s < 300) {
    const moved = res.redirected && res.url.replace(/\/$/, "") !== url.replace(/\/$/, "");
    return moved ? { verdict: "redirected", detail: `${s}, now at ${res.url}` } : { verdict: "ok", detail: String(s) };
  }
  if ([401, 403, 429, 999].includes(s)) return { verdict: "unverified", detail: `${s}: the site blocks automated checks; open it by hand` };
  if (s >= 500) return { verdict: "unverified", detail: `${s}: server error; try again later` };
  return { verdict: "broken", detail: String(s) };
}

async function main() {
  const links = extractLinks(post.body);
  const ids = await headingIds();
  const results: Result[] = [];
  const queue: { url: string; line: number }[] = [];

  for (const { url, line } of links) {
    const at = { url, line: line + post.offset };
    const c = classifyLink(url);
    if (c.kind === "skip") results.push({ ...at, verdict: "skipped", detail: c.reason ?? "" });
    else if (c.kind === "anchor") {
      const id = decodeURIComponent(url.slice(1));
      results.push({ ...at, ...(ids.size === 0 ? { verdict: "skipped", detail: "anchor check unavailable" } : ids.has(id) ? { verdict: "ok", detail: "heading exists" } : { verdict: "broken", detail: `no heading with id "${id}"` }) });
    } else if (c.kind === "internal") results.push({ ...at, ...checkInternal(c.path!) });
    else if (c.kind === "relative") {
      const target = join(post.dir, c.path!.split(/[?#]/)[0]);
      results.push({ ...at, ...(existsSync(target) ? { verdict: "ok", detail: "file next to the post" } : { verdict: "broken", detail: `no file ${relative(ROOT, target)}` }) });
    } else if (offline) results.push({ ...at, verdict: "skipped", detail: "--offline" });
    else queue.push(at);
  }

  // Check other sites eight at a time.
  const workers = Array.from({ length: 8 }, async () => {
    for (let item = queue.shift(); item; item = queue.shift()) results.push({ ...item, ...(await checkExternal(item.url)) });
  });
  await Promise.all(workers);
  results.sort((a, b) => a.line - b.line);

  const count = (v: Verdict) => results.filter((r) => r.verdict === v).length;
  if (json) {
    console.log(JSON.stringify({ post: relative(ROOT, post.file), results }, null, 2));
  } else {
    console.log(`Links in ${relative(ROOT, post.file)}: ${results.length}\n`);
    const icon: Record<Verdict, string> = { broken: "✖", unverified: "?", redirected: "↪", ok: "✓", skipped: "·" };
    for (const v of ["broken", "unverified", "redirected"] as const) {
      for (const r of results.filter((x) => x.verdict === v)) console.log(`${icon[v]} line ${r.line}: ${r.url}\n    ${r.detail}`);
    }
    console.log(`\n${count("ok")} ok, ${count("redirected")} redirected, ${count("unverified")} to check by hand, ${count("broken")} broken, ${count("skipped")} skipped.`);
  }
  process.exit(count("broken") ? 1 : 0);
}

main();
