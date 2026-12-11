// Reel mini-game: hold to lift the marker, release to let it sink. Keep it inside
// the green band, which drifts up and down, until the progress bar fills.

export interface ReelParams {
  durationS: number;
  zoneWidth: number;
  zoneSpeed: number;
  liftPerS: number;
  fallPerS: number;
  fillPerS: number;
  drainPerS: number;
}

export const REEL_PARAMS: ReelParams = {
  durationS: 10,
  zoneWidth: 0.24,
  zoneSpeed: 1.1,
  liftPerS: 1.4,
  fallPerS: 1,
  fillPerS: 0.35,
  drainPerS: 0.25,
};

// Reduced motion slows the band rather than removing the mini-game.
export const reducedMotionReelParams = (params: ReelParams): ReelParams => ({
  ...params,
  zoneSpeed: params.zoneSpeed * 0.6,
});

export interface ReelState {
  t: number;
  marker: number; // 0 = bottom of the meter, 1 = top
  progress: number; // 0..1
}

export type ReelOutcome = "pending" | "caught" | "lost";

export const startReel = (): ReelState => ({ t: 0, marker: 0.5, progress: 0.3 });

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

// The band centre is a sum of two sines so it never repeats exactly; it stays
// fully on the meter for any width.
export function zoneCenter(t: number, params: ReelParams): number {
  const raw = 0.5 + 0.3 * Math.sin(t * params.zoneSpeed) + 0.1 * Math.sin(t * params.zoneSpeed * 2.3 + 1);
  const half = params.zoneWidth / 2;
  return Math.min(1 - half, Math.max(half, raw));
}

export function isInZone(state: ReelState, params: ReelParams): boolean {
  return Math.abs(state.marker - zoneCenter(state.t, params)) <= params.zoneWidth / 2;
}

export function stepReel(
  state: ReelState,
  holding: boolean,
  dt: number,
  params: ReelParams = REEL_PARAMS,
): { state: ReelState; outcome: ReelOutcome } {
  const marker = clamp01(state.marker + (holding ? params.liftPerS : -params.fallPerS) * dt);
  const next: ReelState = { t: state.t + dt, marker, progress: state.progress };
  const inZone = isInZone(next, params);
  next.progress = clamp01(state.progress + (inZone ? params.fillPerS : -params.drainPerS) * dt);

  if (next.progress >= 1) return { state: next, outcome: "caught" };
  if (next.t >= params.durationS || (next.progress <= 0 && next.t > 1)) return { state: next, outcome: "lost" };
  return { state: next, outcome: "pending" };
}
