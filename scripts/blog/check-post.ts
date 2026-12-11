// Check one blog post against the site's rules: frontmatter, authors, series,
// attribution, thumbnail standard, colocated figures and alt text, leftover TODOs.
//
//   bun run blog:check <post-folder | index.mdx | category/slug> [--json]
//
// Exits 1 when there are errors. Used by the finalize-blog-post skill.
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { checkPost, countByLevel, type Finding } from "./lib";
import { ROOT, listPostFiles, loadPost, readPost, registry } from "./files";

const args = process.argv.slice(2);
const json = args.includes("--json");

const post = loadPost(args.find((a) => !a.startsWith("--")));

const otherParts = listPostFiles()
  .filter((f) => f !== post.file)
  .map(readPost)
  .filter((p) => p.data.series !== undefined)
  .map((p) => ({
    id: `${p.category}/${p.slug}`,
    series: String(p.data.series),
    part: Number.isInteger(p.data.seriesPart) ? (p.data.seriesPart as number) : undefined,
  }));

const findings = checkPost({
  data: post.data,
  body: post.body,
  files: readdirSync(post.dir),
  readFile: (name) => readFileSync(join(post.dir, name)),
  authors: registry("authors"),
  series: registry("series"),
  otherParts,
  today: new Date().toISOString().slice(0, 10),
}).map((f): Finding => (f.line ? { ...f, line: f.line + post.offset } : f));

const where = relative(ROOT, post.file);
if (json) {
  console.log(JSON.stringify({ post: where, ...countByLevel(findings), findings }, null, 2));
} else {
  const icon = { error: "✖", warn: "⚠", info: "ℹ" } as const;
  console.log(`Checking ${where}\n`);
  for (const level of ["error", "warn", "info"] as const) {
    for (const f of findings.filter((x) => x.level === level)) {
      console.log(`${icon[level]} ${f.message}${f.line ? ` (line ${f.line})` : ""}`);
      if (f.fix) console.log(`    → ${f.fix}`);
    }
  }
  const { error, warn } = countByLevel(findings);
  console.log(`\n${error} error${error === 1 ? "" : "s"}, ${warn} warning${warn === 1 ? "" : "s"}.`);
}
process.exit(countByLevel(findings).error ? 1 : 0);
