import { ITEMS, itemById, type CatchItem } from "./catalog";
import type { GameEvent } from "./session";

// Versioned key so a future shape change can ignore old saves instead of misreading them.
export const JOURNAL_KEY = "olh.play.dock-fishing.v1";

export interface Journal {
  discovered: string[];
  score: number;
  cleaned: number;
}

export const EMPTY_JOURNAL: Journal = { discovered: [], score: 0, cleaned: 0 };

const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

// Storage is user-editable, so keep only known ids and sane counts.
export function parseJournal(raw: unknown): Journal {
  if (typeof raw !== "object" || raw === null) return EMPTY_JOURNAL;
  const record = raw as Record<string, unknown>;
  const discovered = Array.isArray(record.discovered)
    ? [...new Set(record.discovered.filter((id): id is string => typeof id === "string" && itemById(id) !== undefined))]
    : [];
  return {
    discovered,
    score: isCount(record.score) ? record.score : 0,
    cleaned: isCount(record.cleaned) ? record.cleaned : 0,
  };
}

export function loadJournal(storage: Pick<Storage, "getItem"> | null | undefined): Journal {
  if (!storage) return EMPTY_JOURNAL;
  try {
    const text = storage.getItem(JOURNAL_KEY);
    return text === null ? EMPTY_JOURNAL : parseJournal(JSON.parse(text));
  } catch {
    return EMPTY_JOURNAL;
  }
}

export function saveJournal(storage: Pick<Storage, "setItem"> | null | undefined, journal: Journal): void {
  try {
    storage?.setItem(JOURNAL_KEY, JSON.stringify(journal));
  } catch {
    // Private mode or a full quota: the run still works, it just is not kept.
  }
}

export function applyEvent(journal: Journal, event: GameEvent): Journal {
  if (event.type === "cleaned") {
    return { ...journal, cleaned: journal.cleaned + 1, score: journal.score + event.points };
  }
  return recordCatch(journal, event.item);
}

export function recordCatch(journal: Journal, item: CatchItem): Journal {
  const discovered = journal.discovered.includes(item.id) ? journal.discovered : [...journal.discovered, item.id];
  return { ...journal, discovered, score: journal.score + item.points };
}

export const discoveredItems = (journal: Journal): CatchItem[] =>
  ITEMS.filter((item) => journal.discovered.includes(item.id));
