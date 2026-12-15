/**
 * Transcript search and anchors on the episode page: the pure helpers in
 * src/lib/podcast-transcript.ts, and the Transcript component's filter.
 */
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { highlightParts, searchTranscript, transcriptLines } from "@/lib/podcast-transcript";
import { Transcript } from "@/components/podcast/Transcript";

const text = "Lisa Cao: Hello world.\n\nScott Haines: The world is wide.\n\nWorld, again (and again).\n";

describe("transcriptLines", () => {
  it("numbers paragraphs from 1 and keeps continuation paragraphs as lines of their own", () => {
    expect(transcriptLines("Lisa Cao: One.\n\nMore from Lisa.\n\nScott Haines: Two.")).toEqual([
      { n: 1, speaker: "Lisa Cao", text: "One." },
      { n: 2, text: "More from Lisa." },
      { n: 3, speaker: "Scott Haines", text: "Two." },
    ]);
  });
});

describe("searchTranscript", () => {
  const lines = transcriptLines(text);

  it("counts every occurrence, case-insensitively, and the lines that hold them", () => {
    const r = searchTranscript(lines, "WORLD");
    expect(r.matchCount).toBe(3);
    expect([...r.lines]).toEqual([1, 2, 3]);
  });

  it("treats the query as plain text, not a pattern", () => {
    expect(searchTranscript(lines, "(and").matchCount).toBe(1);
  });

  it("matches nothing for a blank query", () => {
    expect(searchTranscript(lines, "   ").matchCount).toBe(0);
  });
});

describe("highlightParts", () => {
  it("splits around each match and keeps the original casing", () => {
    expect(highlightParts("The World, world.", "world")).toEqual([
      { text: "The ", match: false },
      { text: "World", match: true },
      { text: ", ", match: false },
      { text: "world", match: true },
      { text: ".", match: false },
    ]);
  });
});

describe("Transcript", () => {
  it("filters to matching lines with a match count, and anchors every line as #t-<n>", () => {
    const { container } = render(<Transcript text={text} />);
    expect(container.querySelector("#t-1")).toHaveTextContent("Hello world.");
    expect(container.querySelector("#t-3")).toBeInTheDocument();

    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "wide" } });
    expect(screen.getByText("1 match in 1 line")).toBeInTheDocument();
    expect(container.querySelector("#t-1")).toBeNull();
    expect(container.querySelector("#t-2")).toHaveTextContent("wide");
    expect(container.querySelectorAll("mark")).toHaveLength(1);

    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "nothing here" } });
    expect(screen.getByText("No matches")).toBeInTheDocument();
  });
});
