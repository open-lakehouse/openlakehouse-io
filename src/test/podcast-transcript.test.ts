/**
 * The transcript step of the podcast-episode skill (scripts/podcast/transcript.ts):
 * Riverside exports become the "Speaker: text" layout the episode page renders,
 * with the name corrections from src/content/podcast/transcript-corrections.json.
 */
import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { cleanTranscript, slugify } from "../../scripts/fetch-podcast";
import { episodeSlug, formatTranscript, normalizeTranscript, parseTranscript } from "../../scripts/podcast/transcript";

const riverside = `Lisa Cao (00:01.939)
Hey everyone. Welcome to another week in this week in Open Lake House.

Scott Haines (00:16.088)
It's going pretty well. We talked about data fusion and Hooty RS.

Second paragraph of the same turn.

Scott Haines (01:38:42.67)
Use comet with parquet java, not just parquet.

Lisa Cao (01:38:46.899)
Well, I'll end on the snow at 12:30 (12:30)
`;

describe("parseTranscript", () => {
  it("reads Riverside's timestamped export into speaker turns", () => {
    const { format, segments } = parseTranscript(riverside);
    expect(format).toBe("riverside-timestamped");
    expect(segments.map((s) => [s.speaker, s.start, s.paragraphs.length])).toEqual([
      ["Lisa Cao", "00:01.939", 1],
      ["Scott Haines", "00:16.088", 2],
      ["Scott Haines", "01:38:42.67", 1],
      ["Lisa Cao", "01:38:46.899", 1],
    ]);
  });

  it("doesn't take a spoken line ending in a time for a speaker header", () => {
    const { segments } = parseTranscript(riverside);
    expect(segments.at(-1)?.paragraphs[0]).toBe("Well, I'll end on the snow at 12:30 (12:30)");
  });

  it("reads the site's own layout, keeping continuation paragraphs with their speaker", () => {
    const { format, segments } = parseTranscript("Lisa Cao: Hi.\n\nScott Haines: Hello.\n\nMore from Scott.\n");
    expect(format).toBe("speaker-prefixed");
    expect(segments).toEqual([
      { speaker: "Lisa Cao", paragraphs: ["Hi."] },
      { speaker: "Scott Haines", paragraphs: ["Hello.", "More from Scott."] },
    ]);
  });
});

describe("formatTranscript", () => {
  it("prefixes the first paragraph of each turn and merges back-to-back turns by one speaker", () => {
    expect(
      formatTranscript([
        { speaker: "A B", paragraphs: ["one", "two"] },
        { speaker: "A B", paragraphs: ["three"] },
        { speaker: "C D", paragraphs: ["four"] },
      ]),
    ).toBe("A B: one\n\ntwo\n\nthree\n\nC D: four");
  });
});

describe("normalizeTranscript", () => {
  const { text, report } = normalizeTranscript(riverside);

  it("outputs the layout the episode page renders, without timestamps", () => {
    expect(text.split("\n\n")[0]).toMatch(/^Lisa Cao: Hey everyone\./);
    expect(text).not.toContain("(00:");
    expect(text.endsWith("\n")).toBe(true);
  });

  it("fixes the show name and misheard project names, protecting repo names", () => {
    expect(text).toContain("this week in Open Lakehouse.");
    expect(text).toContain("We talked about DataFusion and hudi-rs.");
    expect(text).toContain("Use Comet with parquet-java, not just Parquet.");
  });

  it("reports which corrections fired, not the ones already spelled right", () => {
    const fired = Object.fromEntries(report.corrections.map((c) => [c.to, c.count]));
    expect(fired).toMatchObject({ DataFusion: 1, Lakehouse: 1, Comet: 1, "parquet-java": 1, Parquet: 1 });
    expect(normalizeTranscript(text).report.corrections).toEqual([]);
  });

  it("reports speakers and the last timestamp", () => {
    expect(report.format).toBe("riverside-timestamped");
    expect(report.speakers.map((s) => [s.speaker, s.turns])).toEqual([
      ["Scott Haines", 1],
      ["Lisa Cao", 2],
    ]);
    expect(report.lastTimestamp).toBe("01:38:46");
  });

  it("renames speakers", () => {
    const renamed = normalizeTranscript("Guest 1 (00:01.0)\nHello.\n", { rename: { "Guest 1": "Melanie Warrick" } });
    expect(renamed.text).toBe("Melanie Warrick: Hello.\n");
  });

  it("renames Riverside's unnamed speaker labels in either layout", () => {
    const rename = { "speaker-0": "Lisa Cao", "speaker-1": "Scott Haines" };
    expect(normalizeTranscript("speaker-0: Hi.\n\nspeaker-1: Hello.\n", { rename }).text).toBe(
      "Lisa Cao: Hi.\n\nScott Haines: Hello.\n",
    );
    expect(normalizeTranscript("speaker-1 (00:01.0)\nHello.\n", { rename }).text).toBe("Scott Haines: Hello.\n");
  });

  it("flags transcripts that still have unnamed speakers", () => {
    expect(normalizeTranscript("speaker-0: Hi.\n").report.speakers.map((s) => s.speaker)).toEqual(["speaker-0"]);
  });

  it("is idempotent", () => {
    expect(normalizeTranscript(text).text).toBe(text);
  });
});

describe("transcript corrections", () => {
  it("leave every committed transcript unchanged (the feed sync applies them on each build)", () => {
    const dir = "src/content/podcast/transcripts";
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".txt"))) {
      const t = readFileSync(`${dir}/${f}`, "utf8");
      expect(cleanTranscript(t), f).toBe(t);
    }
  });

  it("keep idioms and repo names intact", () => {
    expect(cleanTranscript("the tip of the iceberg, delta-rs, delta rust, single arrow lambdas")).toBe(
      "the tip of the iceberg, delta-rs, delta-rs, single arrow lambdas\n",
    );
  });
});

describe("episodeSlug", () => {
  it("matches the slug the feed sync assigns", () => {
    const title = "Iceberg V4 Drops ORC, Polars 2.2 is Out, Spark OBJECT Type, Edge Streaming & Micro Data Engineering";
    expect(episodeSlug(title)).toBe(slugify(title));
    expect(episodeSlug(title).length).toBeLessThanOrEqual(70);
  });
});
