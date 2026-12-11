import { biteDelay, HOOK_WINDOW_S } from "./bite";
import { DIRTY_CHANCE, DIRTY_POINTS, ITEMS, SECURABLE_CHANCE, type CatchItem } from "./catalog";
import { isSolved, makePuzzle, type DirtyPuzzle } from "./puzzle";
import { REEL_PARAMS, startReel, stepReel, type ReelParams, type ReelState } from "./reel";
import type { Rng } from "./random";

export type Phase = "idle" | "casting" | "waiting" | "bite" | "reeling" | "puzzle" | "caught" | "escaped";

export interface Session {
  phase: Phase;
  // Seconds left in the casting or hook-window phases.
  timer: number;
  // Seconds until the fish bites.
  biteIn: number;
  reel: ReelState;
  item: CatchItem | null;
  puzzle: DirtyPuzzle | null;
  message: string;
}

// `press` is an edge (one frame), `holding` is the level while the input is down.
export interface Input {
  press: boolean;
  holding: boolean;
}

export type GameEvent = { type: "caught"; item: CatchItem } | { type: "cleaned"; points: number };

export const CAST_S = 0.6;

export const initialSession = (): Session => ({
  phase: "idle",
  timer: 0,
  biteIn: 0,
  reel: startReel(),
  item: null,
  puzzle: null,
  message: "Press Space or tap the water to cast.",
});

export const NO_INPUT: Input = { press: false, holding: false };

const pickWeighted = (rng: Rng, pool: readonly CatchItem[]): CatchItem => {
  const total = pool.reduce((sum, item) => sum + item.weight, 0);
  let roll = rng() * total;
  for (const item of pool) {
    roll -= item.weight;
    if (roll < 0) return item;
  }
  return pool[pool.length - 1];
};

// Dirty data is rolled first so its share stays fixed regardless of catalog size.
export function rollCatch(rng: Rng): CatchItem | "dirty" {
  if (rng() < DIRTY_CHANCE) return "dirty";
  const kind = rng() < SECURABLE_CHANCE ? "securable" : "record";
  return pickWeighted(rng, ITEMS.filter((item) => item.kind === kind));
}

export function update(
  session: Session,
  dt: number,
  input: Input,
  rng: Rng,
  reelParams: ReelParams = REEL_PARAMS,
): { session: Session; events: GameEvent[] } {
  const events: GameEvent[] = [];
  const s = session;

  switch (s.phase) {
    case "idle":
      if (input.press) {
        return { session: { ...s, phase: "casting", timer: CAST_S, message: "Line out..." }, events };
      }
      return { session: s, events };

    case "casting": {
      const timer = s.timer - dt;
      if (timer > 0) return { session: { ...s, timer }, events };
      return {
        session: { ...s, phase: "waiting", timer: 0, biteIn: biteDelay(rng), message: "Waiting for a bite..." },
        events,
      };
    }

    case "waiting":
      if (input.press) {
        return {
          session: { ...s, phase: "idle", message: "Too eager. The fish saw the line. Cast again." },
          events,
        };
      }
      if (s.biteIn - dt > 0) return { session: { ...s, biteIn: s.biteIn - dt }, events };
      return {
        session: { ...s, phase: "bite", biteIn: 0, timer: HOOK_WINDOW_S, message: "Something tugs! Press to hook it." },
        events,
      };

    case "bite":
      if (input.press) {
        return {
          session: {
            ...s,
            phase: "reeling",
            reel: startReel(),
            message: "Hooked! Hold to lift the marker and keep it in the green band.",
          },
          events,
        };
      }
      if (s.timer - dt > 0) return { session: { ...s, timer: s.timer - dt }, events };
      return { session: { ...s, phase: "escaped", timer: 0, message: "It got away. Cast again." }, events };

    case "reeling": {
      const step = stepReel(s.reel, input.holding, dt, reelParams);
      if (step.outcome === "pending") return { session: { ...s, reel: step.state }, events };
      if (step.outcome === "lost") {
        return { session: { ...s, phase: "escaped", reel: step.state, message: "The line snapped. Cast again." }, events };
      }
      const roll = rollCatch(rng);
      if (roll === "dirty") {
        return {
          session: {
            ...s,
            phase: "puzzle",
            reel: step.state,
            puzzle: makePuzzle(rng),
            message: "Dirty data on the line. Pick the two malformed values.",
          },
          events,
        };
      }
      events.push({ type: "caught", item: roll });
      return {
        session: { ...s, phase: "caught", reel: step.state, item: roll, message: `Caught: ${roll.name}` },
        events,
      };
    }

    case "caught":
    case "escaped":
      if (input.press) return { session: { ...s, phase: "idle", item: null, message: "Press Space or tap the water to cast." }, events };
      return { session: s, events };

    case "puzzle":
      return { session: s, events };
  }
}

// Returns the session unchanged for a wrong answer so the player can retry.
export function solvePuzzle(session: Session, picked: readonly number[]): { session: Session; events: GameEvent[] } {
  if (session.phase !== "puzzle" || !session.puzzle) return { session, events: [] };
  if (!isSolved(session.puzzle, picked)) {
    return { session: { ...session, message: "Not quite. Exactly two values are malformed." }, events: [] };
  }
  return {
    session: {
      ...session,
      phase: "caught",
      puzzle: null,
      item: null,
      message: `Cleaned! +${DIRTY_POINTS} points. Press Space or tap to cast again.`,
    },
    events: [{ type: "cleaned", points: DIRTY_POINTS }],
  };
}
