// Normalize a "This Week in Open Lakehouse" transcript for the site: convert a
// Riverside export to "Speaker: text" paragraphs and fix misheard project and
// people names (src/content/podcast/transcript-corrections.json).
//
//   bun run podcast:transcript <transcript.txt>                       # normalized text to stdout
//   bun run podcast:transcript <transcript.txt> --out <file>          # write it to a file
//   bun run podcast:transcript <transcript.txt> --title "<title>"     # write transcripts/<slug>.txt
//   bun run podcast:transcript --title "<title>"                      # just print the slug for a title
//   bun run podcast:transcript --all                                   # re-apply corrections to every committed transcript
//
// Options:
//   --title "<title>"   The exact episode title as published in Riverside. Writes
//                       src/content/podcast/transcripts/<slug>.txt, the file the
//                       feed sync keeps instead of downloading Riverside's copy.
//   --speaker Old=New   Rename a speaker label (repeatable), e.g. "Guest 1=Melanie Warrick".
//   --force             Replace an existing output file.
//   --json              Print the report as JSON (on stderr when the text goes to stdout).
//   --all               After adding a rule to transcript-corrections.json: apply the
//                       corrections to every file in src/content/podcast/transcripts/
//                       (what the feed sync does on each build, without the network)
//                       and list what changed. Layout is left alone.
//
// Used by the podcast-episode skill (.agents/skills/podcast-episode/SKILL.md).
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { cleanTranscriptReport } from "../fetch-podcast";
import { episodeSlug, normalizeTranscript, type NormalizeReport } from "./transcript";

const PODCAST_DIR = resolve("src/content/podcast");

if (process.argv.includes("--all")) {
  const dir = resolve(PODCAST_DIR, "transcripts");
  let changed = 0;
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".txt")).sort()) {
    const before = readFileSync(resolve(dir, f), "utf8");
    const { text, hits } = cleanTranscriptReport(before);
    if (text === before) continue;
    writeFileSync(resolve(dir, f), text);
    changed++;
    console.log(`${f}: ${hits.map((h) => `${h.to} ×${h.count}`).join(", ")}`);
  }
  console.log(changed ? `updated ${changed} transcript(s); review with git diff --word-diff` : "all transcripts already corrected");
  process.exit(0);
}

const fail = (msg: string): never => {
  console.error(`podcast:transcript: ${msg}`);
  process.exit(1);
};

const args = process.argv.slice(2);
const opts = { title: undefined as string | undefined, out: undefined as string | undefined, force: false, json: false };
const rename: Record<string, string> = {};
const positional: string[] = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  const value = () => args[++i] ?? fail(`${a} needs a value`);
  if (a === "--title") opts.title = value();
  else if (a === "--out") opts.out = value();
  else if (a === "--speaker") {
    const [from, to] = value().split("=").map((s) => s.trim());
    if (!from || !to) fail(`--speaker expects Old=New`);
    rename[from] = to;
  } else if (a === "--force") opts.force = true;
  else if (a === "--json") opts.json = true;
  else if (a.startsWith("--")) fail(`unknown option ${a}`);
  else positional.push(a);
}
type Episode = { slug: string; title: string };
const episodes: Episode[] = existsSync(resolve(PODCAST_DIR, "episodes.json"))
  ? JSON.parse(readFileSync(resolve(PODCAST_DIR, "episodes.json"), "utf8"))
  : [];

// `--title` alone: print the slug the feed sync would assign, for comparing title options.
if (!positional.length && opts.title) {
  const slug = episodeSlug(opts.title);
  const taken = episodes.find((e) => e.slug === slug && e.title !== opts.title);
  console.log(`${slug}  (${opts.title.length} chars)${taken ? `  taken by "${taken.title}"; the sync would use ${slug}-2` : ""}`);
  process.exit(0);
}

const input = positional[0] ?? fail("pass the transcript file to normalize");
if (!existsSync(input)) fail(`no such file: ${input}`);

const { text, report } = normalizeTranscript(readFileSync(input, "utf8"), { rename });

let slug: string | undefined;
const notes: string[] = [];
let outFile = opts.out ? resolve(opts.out) : undefined;
if (opts.title) {
  slug = episodeSlug(opts.title);
  const taken = episodes.find((e) => e.slug === slug);
  if (taken && taken.title !== opts.title)
    notes.push(`slug "${slug}" already belongs to "${taken.title}"; the feed sync would give this episode "${slug}-2"`);
  if (taken && taken.title === opts.title) notes.push(`episode already synced from the feed as "${slug}"`);
  if (existsSync(resolve(PODCAST_DIR, "writeups", `${slug}.mdx`))) notes.push(`write-up exists: writeups/${slug}.mdx`);
  outFile ??= resolve(PODCAST_DIR, "transcripts", `${slug}.txt`);
}

if (outFile) {
  if (existsSync(outFile) && !opts.force) {
    const same = readFileSync(outFile, "utf8") === text;
    if (!same) fail(`${relative(process.cwd(), outFile)} exists and differs; pass --force to replace it`);
    notes.push("output unchanged");
  } else {
    writeFileSync(outFile, text);
  }
} else {
  process.stdout.write(text);
}

const summary = { ...report, slug, out: outFile ? relative(process.cwd(), outFile) : undefined, notes };
const log = outFile ? console.log : console.error;
if (opts.json) log(JSON.stringify(summary, null, 2));
else log(describe(summary));

function describe(s: NormalizeReport & { slug?: string; out?: string; notes: string[] }) {
  const lines = [
    `format: ${s.format}`,
    `speakers: ${s.speakers.map((p) => `${p.speaker} (${p.turns} turns, ${p.words} words)`).join("; ") || "none found"}`,
    `words: ${s.words}${s.lastTimestamp ? `, last turn starts at ${s.lastTimestamp}` : ""}`,
  ];
  if (Object.keys(s.renamed).length) lines.push(`renamed: ${Object.entries(s.renamed).map(([a, b]) => `${a} -> ${b}`).join(", ")}`);
  lines.push(
    s.corrections.length
      ? `corrections (${s.corrections.reduce((n, c) => n + c.count, 0)}):\n${s.corrections.map((c) => `  ${String(c.count).padStart(3)} × /${c.pattern}/ -> ${c.to}`).join("\n")}`
      : "corrections: none",
  );
  if (s.slug) lines.push(`slug: ${s.slug}`);
  if (s.out) lines.push(`wrote: ${s.out}`);
  for (const n of s.notes) lines.push(`note: ${n}`);
  return lines.join("\n");
}
