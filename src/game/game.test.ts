import { describe, expect, it } from "vitest";
import { biteDelay, BITE_MIN_S, BITE_SPREAD_S, HOOK_WINDOW_S } from "./bite";
import { DIRTY_CHANCE, ITEMS, itemById } from "./catalog";
import { applyEvent, EMPTY_JOURNAL, JOURNAL_KEY, loadJournal, parseJournal, recordCatch, saveJournal } from "./journal";
import { badIndices, isSolved, makePuzzle, PUZZLE_BAD, PUZZLE_CELLS } from "./puzzle";
import { createRng } from "./random";
import { REEL_PARAMS, isInZone, reducedMotionReelParams, startReel, stepReel, zoneCenter, type ReelState } from "./reel";
import { CAST_S, initialSession, NO_INPUT, rollCatch, solvePuzzle, update, type Input, type Session } from "./session";

const constantRng = (value: number) => () => value;

// Runs the session until `done` says stop, feeding one input per frame.
function run(
  session: Session,
  rng: () => number,
  frames: number,
  inputAt: (frame: number, s: Session) => Input,
  dt = 1 / 60,
) {
  let s = session;
  const events: ReturnType<typeof update>["events"] = [];
  for (let i = 0; i < frames; i++) {
    const out = update(s, dt, inputAt(i, s), rng);
    s = out.session;
    events.push(...out.events);
  }
  return { session: s, events };
}

// Drives a reel by holding whenever the marker is below the band.
function trackReel(session: Session, rng: () => number): Session {
  let s = session;
  for (let i = 0; i < 60 * 15 && s.phase === "reeling"; i++) {
    const holding = s.reel.marker < zoneCenter(s.reel.t, REEL_PARAMS);
    s = update(s, 1 / 60, { press: false, holding }, rng).session;
  }
  return s;
}

describe("random", () => {
  it("is deterministic for a seed and stays in [0, 1)", () => {
    const a = createRng(42);
    const b = createRng(42);
    for (let i = 0; i < 200; i++) {
      const v = a();
      expect(v).toBe(b());
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe("catch roll", () => {
  it("rolls dirty data at about the configured rate", () => {
    const rng = createRng(7);
    const n = 20000;
    let dirty = 0;
    for (let i = 0; i < n; i++) if (rollCatch(rng) === "dirty") dirty++;
    expect(dirty / n).toBeCloseTo(DIRTY_CHANCE, 1);
  });

  it("only returns catalog items otherwise", () => {
    const rng = createRng(11);
    for (let i = 0; i < 500; i++) {
      const roll = rollCatch(rng);
      if (roll !== "dirty") expect(ITEMS).toContain(roll);
    }
  });

  it("keeps catalog ids unique", () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
  });
});

describe("bite delay", () => {
  it("stays within the configured window", () => {
    expect(biteDelay(constantRng(0))).toBe(BITE_MIN_S);
    expect(biteDelay(constantRng(0.999999))).toBeLessThanOrEqual(BITE_MIN_S + BITE_SPREAD_S);
  });
});

describe("reel", () => {
  it("keeps the band on the meter", () => {
    for (let t = 0; t < 60; t += 0.05) {
      const c = zoneCenter(t, REEL_PARAMS);
      expect(c).toBeGreaterThanOrEqual(REEL_PARAMS.zoneWidth / 2);
      expect(c).toBeLessThanOrEqual(1 - REEL_PARAMS.zoneWidth / 2);
    }
  });

  it("catches when the marker tracks the band", () => {
    let state: ReelState = startReel();
    let outcome = "pending";
    for (let i = 0; i < 60 * 12 && outcome === "pending"; i++) {
      const holding = state.marker < zoneCenter(state.t, REEL_PARAMS);
      ({ state, outcome } = stepReel(state, holding, 1 / 60));
    }
    expect(outcome).toBe("caught");
  });

  it("loses when the marker never enters the band", () => {
    let state: ReelState = { t: 0, marker: 0, progress: 0.3 };
    let outcome = "pending";
    // Hold the marker at the very bottom, below the band for the whole reel.
    for (let i = 0; i < 60 * 15 && outcome === "pending"; i++) {
      ({ state, outcome } = stepReel(state, false, 1 / 60));
      if (isInZone(state, REEL_PARAMS)) state.marker = 0;
    }
    expect(outcome).toBe("lost");
  });

  it("keeps the marker within [0, 1]", () => {
    let state = startReel();
    for (let i = 0; i < 600; i++) {
      state = stepReel(state, true, 1 / 60).state;
      expect(state.marker).toBeLessThanOrEqual(1);
      expect(state.marker).toBeGreaterThanOrEqual(0);
    }
  });

  it("slows the band under reduced motion", () => {
    expect(reducedMotionReelParams(REEL_PARAMS).zoneSpeed).toBeLessThan(REEL_PARAMS.zoneSpeed);
  });
});

describe("dirty-data puzzle", () => {
  it("has five cells with exactly two malformed values", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const puzzle = makePuzzle(createRng(seed));
      expect(puzzle.cells).toHaveLength(PUZZLE_CELLS);
      expect(badIndices(puzzle)).toHaveLength(PUZZLE_BAD);
      expect(new Set(puzzle.cells.map((c) => c.value)).size).toBe(PUZZLE_CELLS);
    }
  });

  it("accepts only the malformed pair", () => {
    const puzzle = makePuzzle(createRng(3));
    const [a, b] = badIndices(puzzle);
    expect(isSolved(puzzle, [a, b])).toBe(true);
    expect(isSolved(puzzle, [b, a])).toBe(true);
    expect(isSolved(puzzle, [a, a])).toBe(false);
    expect(isSolved(puzzle, [a])).toBe(false);
    const clean = puzzle.cells.findIndex((c) => !c.malformed);
    expect(isSolved(puzzle, [a, clean])).toBe(false);
  });
});

describe("session", () => {
  it("walks cast, wait, bite, reel and catch", () => {
    const rng = createRng(5);
    let s = initialSession();
    ({ session: s } = run(s, rng, 1, () => ({ press: true, holding: false })));
    expect(s.phase).toBe("casting");
    ({ session: s } = run(s, rng, Math.ceil(CAST_S * 60) + 1, () => NO_INPUT));
    expect(s.phase).toBe("waiting");

    // Wait out the bite without pressing, then hook it.
    for (let i = 0; i < 60 * 10 && s.phase === "waiting"; i++) ({ session: s } = run(s, rng, 1, () => NO_INPUT));
    expect(s.phase).toBe("bite");

    ({ session: s } = run(s, rng, 1, () => ({ press: true, holding: false })));
    expect(s.phase).toBe("reeling");
    expect(trackReel(s, rng).phase).toBe("caught");
  });

  it("spooks the fish when the player presses while waiting", () => {
    const rng = constantRng(0.5);
    const waiting: Session = { ...initialSession(), phase: "waiting", biteIn: 5 };
    const out = update(waiting, 1 / 60, { press: true, holding: false }, rng);
    expect(out.session.phase).toBe("idle");
    expect(out.events).toEqual([]);
  });

  it("lets the fish get away when the hook window expires", () => {
    const bite: Session = { ...initialSession(), phase: "bite", timer: HOOK_WINDOW_S };
    const { session } = run(bite, constantRng(0.5), 60 * 2, () => NO_INPUT);
    expect(session.phase).toBe("escaped");
  });

  it("emits a caught event for an item", () => {
    // A low rng value rolls dirty, so pick a value that rolls a record instead.
    const rng = constantRng(0.5);
    let s: Session = { ...initialSession(), phase: "reeling", reel: startReel() };
    const events: ReturnType<typeof update>["events"] = [];
    for (let i = 0; i < 60 * 15 && s.phase === "reeling"; i++) {
      const holding = s.reel.marker < zoneCenter(s.reel.t, REEL_PARAMS);
      const out = update(s, 1 / 60, { press: false, holding }, rng);
      s = out.session;
      events.push(...out.events);
    }
    expect(s.phase).toBe("caught");
    expect(events).toEqual([{ type: "caught", item: s.item }]);
  });

  it("opens the puzzle instead of an item for dirty data", () => {
    const reeling: Session = { ...initialSession(), phase: "reeling", reel: startReel() };
    const puzzled = trackReel(reeling, constantRng(0));
    expect(puzzled.phase).toBe("puzzle");
    expect(puzzled.puzzle).not.toBeNull();
  });

  it("pays out on a solved puzzle and keeps it open on a wrong answer", () => {
    const puzzle = makePuzzle(createRng(9));
    const open: Session = { ...initialSession(), phase: "puzzle", puzzle };
    const wrong = solvePuzzle(open, [0, 0]);
    expect(wrong.session.phase).toBe("puzzle");
    expect(wrong.events).toEqual([]);

    const right = solvePuzzle(open, badIndices(puzzle));
    expect(right.session.phase).toBe("caught");
    expect(right.events).toEqual([{ type: "cleaned", points: expect.any(Number) }]);
  });

  it("ignores puzzle answers outside the puzzle phase", () => {
    const out = solvePuzzle(initialSession(), [0, 1]);
    expect(out.events).toEqual([]);
    expect(out.session.phase).toBe("idle");
  });
});

describe("journal", () => {
  it("records each discovery once but scores every catch", () => {
    const item = itemById("table-trout-counts")!;
    const once = recordCatch(EMPTY_JOURNAL, item);
    const twice = recordCatch(once, item);
    expect(twice.discovered).toEqual([item.id]);
    expect(twice.score).toBe(item.points * 2);
  });

  it("counts cleaned dirty data", () => {
    const j = applyEvent(EMPTY_JOURNAL, { type: "cleaned", points: 15 });
    expect(j).toEqual({ discovered: [], score: 15, cleaned: 1 });
  });

  it("drops unknown ids and bad counts from stored data", () => {
    const parsed = parseJournal({
      discovered: ["table-trout-counts", "not-an-item", 4],
      score: -3,
      cleaned: 2.5,
    });
    expect(parsed).toEqual({ discovered: ["table-trout-counts"], score: 0, cleaned: 0 });
    expect(parseJournal("garbage")).toEqual(EMPTY_JOURNAL);
  });

  it("survives corrupt JSON in storage", () => {
    const storage = { getItem: () => "{not json", setItem: () => {} };
    expect(loadJournal(storage)).toEqual(EMPTY_JOURNAL);
    expect(loadJournal(null)).toEqual(EMPTY_JOURNAL);
  });

  it("round-trips through storage and tolerates a full quota", () => {
    const data = new Map<string, string>();
    const storage = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => data.set(k, v),
    };
    const saved = recordCatch(EMPTY_JOURNAL, itemById("model-lake-keeper")!);
    saveJournal(storage, saved);
    expect(data.has(JOURNAL_KEY)).toBe(true);
    expect(loadJournal(storage)).toEqual(saved);

    const full = { getItem: () => null, setItem: () => { throw new Error("quota"); } };
    expect(() => saveJournal(full, saved)).not.toThrow();
  });
});
