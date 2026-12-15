/** One paragraph of a transcript. `n` is its 1-based position, the stable anchor `#t-<n>`. */
export type TranscriptLine = { n: number; speaker?: string; text: string };

/** Speaker lines look like "Scott Haines: text". */
const SPEAKER = /^([A-Z][\w .'-]{1,40}):\s([\s\S]*)$/;

/** Split a transcript into its paragraphs; a speaker turn and its continuation paragraphs are separate lines. */
export const transcriptLines = (text: string): TranscriptLine[] =>
  text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((para, i) => {
      const m = para.match(SPEAKER);
      return m ? { n: i + 1, speaker: m[1], text: m[2] } : { n: i + 1, text: para };
    });

export type TranscriptSearch = {
  /** Number of occurrences of the query across all lines. */
  matchCount: number;
  /** Line numbers (`n`) that contain the query. */
  lines: Set<number>;
};

/** Case-insensitive search of the spoken text. An empty query matches nothing. */
export const searchTranscript = (lines: TranscriptLine[], query: string): TranscriptSearch => {
  const q = query.trim().toLowerCase();
  const result: TranscriptSearch = { matchCount: 0, lines: new Set() };
  if (!q) return result;
  for (const line of lines) {
    const haystack = line.text.toLowerCase();
    let at = haystack.indexOf(q);
    while (at !== -1) {
      result.matchCount++;
      result.lines.add(line.n);
      at = haystack.indexOf(q, at + q.length);
    }
  }
  return result;
};

/** Split text into runs so the matches can be wrapped in <mark>. Same matching rules as searchTranscript. */
export const highlightParts = (text: string, query: string): { text: string; match: boolean }[] => {
  const q = query.trim().toLowerCase();
  if (!q) return [{ text, match: false }];
  const lower = text.toLowerCase();
  // Some characters change length when lowercased, which would shift the offsets.
  if (lower.length !== text.length) return [{ text, match: false }];
  const parts: { text: string; match: boolean }[] = [];
  let from = 0;
  let at = lower.indexOf(q);
  while (at !== -1) {
    if (at > from) parts.push({ text: text.slice(from, at), match: false });
    parts.push({ text: text.slice(at, at + q.length), match: true });
    from = at + q.length;
    at = lower.indexOf(q, from);
  }
  if (from < text.length) parts.push({ text: text.slice(from), match: false });
  return parts;
};
