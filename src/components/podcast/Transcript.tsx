import { useEffect, useMemo, useState } from "react";
import { Link2, Search } from "lucide-react";
import { highlightParts, searchTranscript, transcriptLines } from "@/lib/podcast-transcript";

const LINE_HASH = /^#t-(\d+)$/;
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

/**
 * The full transcript, collapsed by default. Search filters to matching lines
 * and highlights the words; each paragraph has an anchor (#t-<n>) that opens
 * the transcript and scrolls to it.
 */
export const Transcript = ({ text }: { text?: string }) => {
  const lines = useMemo(() => (text ? transcriptLines(text) : []), [text]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [scrollTo, setScrollTo] = useState<string>();
  const term = query.trim();
  const search = useMemo(() => searchTranscript(lines, term), [lines, term]);
  const shown = term ? lines.filter((l) => search.lines.has(l.n)) : lines;

  useEffect(() => {
    // A line link clicked while the search hides that line would otherwise scroll to nothing.
    const follow = () => {
      const m = window.location.hash.match(LINE_HASH);
      if (!m) return;
      const n = Number(m[1]);
      setOpen(true);
      setQuery((q) => (q && !searchTranscript(lines, q).lines.has(n) ? "" : q));
      setScrollTo(`t-${n}`);
    };
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [lines]);

  useEffect(() => {
    if (!open || !scrollTo) return;
    document.getElementById(scrollTo)?.scrollIntoView({ block: "center" });
    setScrollTo(undefined);
  }, [open, scrollTo]);

  const status = !term
    ? ""
    : search.matchCount
      ? `${search.matchCount} ${plural(search.matchCount, "match", "matches")} in ${search.lines.size} ${plural(search.lines.size, "line", "lines")}`
      : "No matches";

  return (
    <div>
      <div role="search" className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <label className="relative w-full sm:max-w-sm">
          <span className="sr-only">Search the transcript</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            disabled={!text}
            onChange={(ev) => {
              setQuery(ev.target.value);
              if (ev.target.value.trim()) setOpen(true);
            }}
            placeholder="Search the transcript"
            className="h-10 w-full rounded-full border border-border bg-background pl-10 pr-4 text-sm outline-none focus:border-primary/60 disabled:opacity-60"
          />
        </label>
        <p aria-live="polite" className="text-sm text-muted-foreground">{status}</p>
      </div>

      <details
        open={open}
        onToggle={(ev) => setOpen(ev.currentTarget.open)}
        className="rounded-2xl border border-border bg-card"
      >
        <summary className="cursor-pointer px-6 py-4 font-medium text-primary">
          {term ? "Matching lines" : "Show the full transcript"}
        </summary>
        <div className="px-6 pb-6 text-muted-foreground">
          {!text ? (
            <p>Loading the transcript...</p>
          ) : shown.length === 0 ? (
            <p>No lines match.</p>
          ) : (
            <div className="flex flex-col gap-4 text-[0.95rem] leading-relaxed">
              {shown.map((line) => (
                <p key={line.n} id={`t-${line.n}`} className="group scroll-mt-28">
                  {line.speaker && (
                    <>
                      <strong className="font-semibold text-foreground">{line.speaker}:</strong>{" "}
                    </>
                  )}
                  {highlightParts(line.text, term).map((part, i) =>
                    part.match ? (
                      <mark key={i} className="rounded-sm bg-yellow-200 px-0.5 text-foreground dark:bg-yellow-700/60">
                        {part.text}
                      </mark>
                    ) : (
                      <span key={i}>{part.text}</span>
                    ),
                  )}{" "}
                  <a
                    href={`#t-${line.n}`}
                    aria-label={`Link to transcript line ${line.n}`}
                    className="inline-flex align-middle text-muted-foreground/50 hover:text-primary focus-visible:text-primary"
                  >
                    <Link2 aria-hidden="true" className="h-3.5 w-3.5" />
                  </a>
                </p>
              ))}
            </div>
          )}
        </div>
      </details>
    </div>
  );
};
