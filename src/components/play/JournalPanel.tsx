import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { ITEMS } from "@/game/catalog";
import type { Journal } from "@/game/journal";

export function JournalPanel({ journal, onClose }: { journal: Journal; onClose: () => void }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);

  return (
    <section aria-labelledby="dock-journal-title" className="rounded-lg border border-border bg-card p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="dock-journal-title" ref={headingRef} tabIndex={-1} className="text-lg font-semibold outline-none">
            Journal
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">Things pulled from the lake. Entries you have not found stay hidden.</p>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose}>
          Close
        </Button>
      </div>

      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {ITEMS.map((item) => {
          const found = journal.discovered.includes(item.id);
          return (
            <li key={item.id} className="rounded-md border border-border p-3">
              <p className="text-xs uppercase tracking-wide text-primary">{item.kind === "securable" ? "Securable" : "Clean record"}</p>
              {found ? (
                <>
                  <p className="mt-1 font-mono text-sm break-all">{item.name}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{item.flavor}</p>
                </>
              ) : (
                <p className="mt-1 text-sm text-muted-foreground">Not found yet.</p>
              )}
            </li>
          );
        })}
      </ul>

      <p className="mt-4 text-sm text-muted-foreground">
        Score <span className="font-semibold text-foreground tabular-nums">{journal.score}</span>
        <span className="mx-2" aria-hidden="true">·</span>
        Dirty data cleaned <span className="font-semibold text-foreground tabular-nums">{journal.cleaned}</span>
      </p>
    </section>
  );
}
