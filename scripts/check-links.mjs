// Fails when a prerendered page links to an internal path that Vercel will not
// serve. Run after the production build:
//
//   node scripts/check-links.mjs [dist-dir]
//
// An internal href resolves when it names a file in dist (page, .md twin or
// public asset) or matches a redirect in vercel.json. External links are out
// of scope. Anchors are only checked for the path, not for #fragments.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

const SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const ANCHOR_HREF = /<a\b[^>]*?\shref="([^"]*)"/g;

const decodeAttr = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'");

const walkHtml = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return walkHtml(full);
    return entry.name.endsWith(".html") ? [full] : [];
  });

/** URL path of the page a prerendered file serves, e.g. dist/blog/x/index.html -> /blog/x/. */
export const pageUrlFor = (distDir, file) => {
  const rel = relative(distDir, file).split(sep).join("/");
  if (rel === "index.html") return "/";
  if (rel.endsWith("/index.html")) return `/${rel.slice(0, -"index.html".length)}`;
  return `/${rel.slice(0, -".html".length)}`;
};

/** Source patterns from vercel.json; `:path*` matches any remaining segments. */
export const redirectMatchers = (vercelConfig) =>
  (vercelConfig.redirects ?? []).map(({ source }) => {
    const pattern = source
      .split(":path*")
      .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .join(".*");
    return new RegExp(`^${pattern.replace(/\/$/, "")}/?$`);
  });

const isFile = (p) => existsSync(p) && statSync(p).isFile();

/** Returns the internal path an href points to, or null when it is out of scope. */
export const internalTarget = (href, pageUrl) => {
  const raw = decodeAttr(href).trim();
  if (!raw || raw.startsWith("#") || raw.startsWith("//") || SCHEME.test(raw)) return null;
  const withoutHash = raw.split("#")[0].split("?")[0];
  if (!withoutHash) return null;
  const url = new URL(withoutHash, `https://site.invalid${pageUrl}`);
  return decodeURIComponent(url.pathname);
};

/** Files that would answer a request for this path under cleanUrls. */
const candidatesFor = (distDir, path) => {
  const base = join(distDir, path);
  if (path === "/" || path.endsWith("/")) return [join(base, "index.html")];
  return [base, `${base}.html`, join(base, "index.html")];
};

export const findBrokenLinks = (distDir, vercelConfig = {}) => {
  const matchers = redirectMatchers(vercelConfig);
  const broken = new Map();
  for (const file of walkHtml(distDir)) {
    const pageUrl = pageUrlFor(distDir, file);
    const html = readFileSync(file, "utf8");
    for (const [, href] of html.matchAll(ANCHOR_HREF)) {
      const target = internalTarget(href, pageUrl);
      if (target === null) continue;
      if (matchers.some((re) => re.test(target))) continue;
      if (candidatesFor(distDir, target).some(isFile)) continue;
      const key = `${target} (from ${pageUrl})`;
      broken.set(key, { target, from: pageUrl, href: decodeAttr(href) });
    }
  }
  return [...broken.values()];
};

const main = () => {
  const distDir = resolve(process.argv[2] ?? "dist");
  if (!existsSync(distDir)) {
    console.error(`[check-links] ${distDir} does not exist; run the production build first`);
    process.exit(1);
  }
  const vercelConfig = existsSync("vercel.json") ? JSON.parse(readFileSync("vercel.json", "utf8")) : {};
  const broken = findBrokenLinks(distDir, vercelConfig);
  if (broken.length) {
    console.error(`[check-links] ${broken.length} broken internal link(s):`);
    for (const b of broken) console.error(`  ${b.from} -> ${b.href}`);
    process.exit(1);
  }
  console.log(`[check-links] no broken internal links in ${walkHtml(distDir).length} HTML files`);
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
