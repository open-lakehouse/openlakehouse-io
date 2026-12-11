import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PUZZLE_BAD, type DirtyPuzzle } from "@/game/puzzle";

export function PuzzlePanel({ puzzle, onSubmit }: { puzzle: DirtyPuzzle; onSubmit: (picked: number[]) => void }) {
  const [picked, setPicked] = useState<number[]>([]);

  const toggle = (index: number) => {
    setPicked((current) => {
      if (current.includes(index)) return current.filter((i) => i !== index);
      return current.length < PUZZLE_BAD ? [...current, index] : current;
    });
  };

  return (
    <section aria-labelledby="dock-puzzle-title" className="rounded-lg border border-border bg-card p-5 shadow-card">
      <h2 id="dock-puzzle-title" className="text-lg font-semibold">
        Dirty data
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Column <span className="font-mono text-foreground">{puzzle.column}</span> should hold decimal numbers. Pick the{" "}
        {PUZZLE_BAD} values that do not parse.
      </p>

      <div role="group" aria-label={`Values in ${puzzle.column}`} className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {puzzle.cells.map((cell, index) => {
          const on = picked.includes(index);
          return (
            <button
              key={index}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(index)}
              className={`rounded-md border px-3 py-2 font-mono text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                on ? "border-primary bg-primary/10 text-foreground" : "border-border bg-background text-foreground hover:bg-muted"
              }`}
            >
              {cell.value}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {picked.length} of {PUZZLE_BAD} selected
        </p>
        <Button size="sm" disabled={picked.length !== PUZZLE_BAD} onClick={() => onSubmit(picked)}>
          Clean it up
        </Button>
      </div>
    </section>
  );
}
