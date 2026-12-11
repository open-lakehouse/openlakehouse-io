import type { Rng } from "./random";

// Fish wait a few seconds before biting, so a tap on the line is not a shortcut.
export const BITE_MIN_S = 1.5;
export const BITE_SPREAD_S = 3.5;
// Time the bobber stays down before the fish gives up.
export const HOOK_WINDOW_S = 1.2;

export const biteDelay = (rng: Rng): number => BITE_MIN_S + rng() * BITE_SPREAD_S;
