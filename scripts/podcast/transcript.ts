// Turn a podcast transcript into the format the episode page renders
// (src/pages/podcast/EpisodePage.tsx): paragraphs separated by blank lines, the
// first paragraph of each turn prefixed "Speaker Name: ". Then apply the same
// name corrections the feed sync uses (src/content/podcast/transcript-corrections.json).
//
// Reads two layouts:
//   - Riverside's timestamped export: a "Lisa Cao (00:01.939)" line, then that
//     speaker's paragraphs until the next header.
//   - The site's own layout ("Lisa Cao: text"), so the step is idempotent.
import { cleanTranscriptReport, slugify, type CorrectionHit } from "../fetch-podcast";

export type Segment = { speaker?: string; start?: string; paragraphs: string[] };
export type TranscriptFormat = "riverside-timestamped" | "speaker-prefixed" | "plain";

/** Riverside's label when it can't tell who's talking ("speaker-0"); rename it with --speaker. */
const UNNAMED = "speaker-\\d+";
/** "Lisa Cao (00:01.939)", "Scott Haines (01:38:42.67)": one to five capitalized words, then the time. */
const HEADER = new RegExp(
  `^([A-Z][\\w.'-]*(?: [A-Z0-9][\\w.'-]*){0,4}|${UNNAMED}) \\(((?:\\d{1,2}:)?\\d{1,2}:\\d{2}(?:\\.\\d+)?)\\)\\s*$`,
);
/** The episode page's <Transcript> rule (a paragraph that starts "Name: "), plus unnamed labels. */
const PREFIX = new RegExp(`^([A-Z][\\w .'-]{1,40}|${UNNAMED}):\\s([\\s\\S]*)$`);

const paragraphsOf = (text: string) =>
  text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);

export function parseTranscript(raw: string): { format: TranscriptFormat; segments: Segment[] } {
  const text = raw.replace(/\r\n/g, "\n").replace(/^\uFEFF/, "");
  const lines = text.split("\n");

  if (lines.some((l) => HEADER.test(l.trim()))) {
    const segments: Segment[] = [];
    let current: Segment = { paragraphs: [] };
    let buffer: string[] = [];
    const flush = () => {
      if (buffer.length) current.paragraphs.push(...paragraphsOf(buffer.join("\n")));
      buffer = [];
    };
    for (const line of lines) {
      const m = line.trim().match(HEADER);
      if (m) {
        flush();
        if (current.speaker || current.paragraphs.length) segments.push(current);
        current = { speaker: m[1].trim(), start: m[2], paragraphs: [] };
      } else {
        buffer.push(line);
      }
    }
    flush();
    segments.push(current);
    return { format: "riverside-timestamped", segments: segments.filter((s) => s.paragraphs.length) };
  }

  const segments: Segment[] = [];
  let prefixed = false;
  for (const para of paragraphsOf(text)) {
    const m = para.match(PREFIX);
    if (m) {
      prefixed = true;
      segments.push({ speaker: m[1].trim(), paragraphs: [m[2].trim()] });
    } else if (segments.length) {
      segments[segments.length - 1].paragraphs.push(para);
    } else {
      segments.push({ paragraphs: [para] });
    }
  }
  return { format: prefixed ? "speaker-prefixed" : "plain", segments };
}

/**
 * Site layout: consecutive turns by the same speaker merge, the first paragraph
 * of a turn carries "Name: ", and timestamps are dropped (the page doesn't use them).
 */
export function formatTranscript(segments: Segment[]): string {
  const merged: Segment[] = [];
  for (const s of segments) {
    const last = merged[merged.length - 1];
    if (last && s.speaker && last.speaker === s.speaker) last.paragraphs.push(...s.paragraphs);
    else merged.push({ ...s, paragraphs: [...s.paragraphs] });
  }
  return merged
    .map((s) => s.paragraphs.map((p, i) => (i === 0 && s.speaker ? `${s.speaker}: ${p}` : p)).join("\n\n"))
    .join("\n\n");
}

/** "01:38:42.67" -> "01:38:42"; "05:19.699" -> "00:05:19". */
const hhmmss = (ts?: string) => {
  if (!ts) return undefined;
  const parts = ts.split(".")[0].split(":").map((n) => n.padStart(2, "0"));
  while (parts.length < 3) parts.unshift("00");
  return parts.join(":");
};

export type SpeakerStats = { speaker: string; turns: number; words: number };
export type NormalizeReport = {
  format: TranscriptFormat;
  speakers: SpeakerStats[];
  /** Start of the last turn, HH:MM:SS: a lower bound on the episode length. */
  lastTimestamp?: string;
  words: number;
  corrections: CorrectionHit[];
  renamed: Record<string, string>;
};

export function normalizeTranscript(
  raw: string,
  opts: { rename?: Record<string, string> } = {},
): { text: string; report: NormalizeReport } {
  const rename = opts.rename ?? {};
  const { format, segments } = parseTranscript(raw);
  for (const s of segments) if (s.speaker && rename[s.speaker]) s.speaker = rename[s.speaker];

  const { text, hits } = cleanTranscriptReport(formatTranscript(segments));

  // Stats come from the cleaned text so they show the corrected speaker names.
  const stats = new Map<string, SpeakerStats>();
  let words = 0;
  for (const s of parseTranscript(text).segments) {
    const n = s.paragraphs.join(" ").split(/\s+/).filter(Boolean).length;
    words += n;
    if (!s.speaker) continue;
    const st = stats.get(s.speaker) ?? { speaker: s.speaker, turns: 0, words: 0 };
    st.turns++;
    st.words += n;
    stats.set(s.speaker, st);
  }
  return {
    text,
    report: {
      format,
      speakers: [...stats.values()].sort((a, b) => b.words - a.words),
      lastTimestamp: hhmmss([...segments].reverse().find((s) => s.start)?.start),
      words,
      corrections: hits.sort((a, b) => b.count - a.count),
      renamed: rename,
    },
  };
}

/** The slug scripts/fetch-podcast.ts will give an episode with this title (unless it's taken). */
export const episodeSlug = (title: string) => slugify(title);
