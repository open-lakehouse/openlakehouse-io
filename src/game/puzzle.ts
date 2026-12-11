import { shuffle, type Rng } from "./random";

// Dirty-data puzzle: a column with a few malformed values mixed into clean ones.
// The player picks the malformed ones; any other selection is wrong.

export const PUZZLE_COLUMN = "tide_level_m";
export const PUZZLE_CELLS = 5;
export const PUZZLE_BAD = 2;

const CLEAN_VALUES = ["1.72", "0.38", "2.10", "-0.05", "1.04", "0.91"] as const;
const DIRTY_VALUES = ["1.7.2", "N/A", "two point one", "1,72", "1.72m", "--0.4"] as const;

export interface PuzzleCell {
  value: string;
  malformed: boolean;
}

export interface DirtyPuzzle {
  column: string;
  cells: PuzzleCell[];
}

export function makePuzzle(rng: Rng): DirtyPuzzle {
  const clean = shuffle(rng, CLEAN_VALUES).slice(0, PUZZLE_CELLS - PUZZLE_BAD);
  const dirty = shuffle(rng, DIRTY_VALUES).slice(0, PUZZLE_BAD);
  const cells: PuzzleCell[] = shuffle(rng, [
    ...clean.map((value) => ({ value, malformed: false })),
    ...dirty.map((value) => ({ value, malformed: true })),
  ]);
  return { column: PUZZLE_COLUMN, cells };
}

export function badIndices(puzzle: DirtyPuzzle): number[] {
  return puzzle.cells.flatMap((cell, i) => (cell.malformed ? [i] : []));
}

export function isSolved(puzzle: DirtyPuzzle, picked: readonly number[]): boolean {
  const unique = new Set(picked);
  if (unique.size !== PUZZLE_BAD || picked.length !== PUZZLE_BAD) return false;
  return badIndices(puzzle).every((i) => unique.has(i));
}
