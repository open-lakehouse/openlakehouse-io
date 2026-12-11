import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Button } from "@/components/ui/button";
import { applyEvent, EMPTY_JOURNAL, loadJournal, saveJournal, type Journal } from "@/game/journal";
import { REEL_PARAMS, reducedMotionReelParams } from "@/game/reel";
import { initialSession, solvePuzzle, update, type Session, type Input } from "@/game/session";
import type { DirtyPuzzle } from "@/game/puzzle";
import { ITEMS } from "@/game/catalog";
import { JournalPanel } from "./JournalPanel";
import { HowToPanel } from "./HowToPanel";
import { PuzzlePanel } from "./PuzzlePanel";
import { readPalette, type Palette } from "./palette";
import { drawScene, SCENE_H, SCENE_W, type SceneSprites } from "./scene";

type Panel = "journal" | "help" | null;

interface Snapshot {
  phase: Session["phase"];
  message: string;
  puzzle: DirtyPuzzle | null;
}

const SPRITE_SRCS = {
  pine: "/assets/hero-sprite-pine.png",
  bush: "/assets/hero-sprite-bush.png",
  dock: "/assets/hero-sprite-dock.png",
  cloud: "/assets/hero-cloud-small.png",
} as const;

const storageOrNull = (): Storage | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

const isTypingTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

export function DockFishing() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sessionRef = useRef<Session>(initialSession());
  const inputRef = useRef<Input>({ press: false, holding: false });
  const spaceOwnedRef = useRef(false);
  const journalRef = useRef<Journal>(EMPTY_JOURNAL);
  const panelRef = useRef<Panel>(null);
  const pausedRef = useRef(false);
  const reducedRef = useRef(false);
  const paletteRef = useRef<Palette | null>(null);
  const spritesRef = useRef<SceneSprites>({});
  const snapshotRef = useRef<Snapshot | null>(null);
  const rng = useRef(Math.random).current;

  const [journal, setJournal] = useState<Journal>(EMPTY_JOURNAL);
  const [snapshot, setSnapshot] = useState<Snapshot>({ phase: "idle", message: sessionRef.current.message, puzzle: null });
  const [panel, setPanel] = useState<Panel>(null);
  const [paused, setPaused] = useState(false);

  // Journal reads storage once; later writes go through commitJournal.
  useEffect(() => {
    const loaded = loadJournal(storageOrNull());
    journalRef.current = loaded;
    setJournal(loaded);
    reducedRef.current = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  }, []);

  useEffect(() => {
    panelRef.current = panel;
    pausedRef.current = paused || panel !== null;
    if (pausedRef.current) inputRef.current = { press: false, holding: false };
  }, [panel, paused]);

  useEffect(() => {
    const sprites: SceneSprites = {};
    const entries = Object.entries(SPRITE_SRCS) as [keyof SceneSprites, string][];
    for (const [key, src] of entries) {
      const img = new Image();
      img.src = src;
      sprites[key] = img;
    }
    spritesRef.current = sprites;
  }, []);

  const commitJournal = useCallback((update: (j: Journal) => Journal) => {
    journalRef.current = update(journalRef.current);
    saveJournal(storageOrNull(), journalRef.current);
    setJournal(journalRef.current);
  }, []);

  const pushSnapshot = useCallback(() => {
    const s = sessionRef.current;
    const prev = snapshotRef.current;
    if (prev && prev.phase === s.phase && prev.message === s.message && prev.puzzle === s.puzzle) return;
    const next: Snapshot = { phase: s.phase, message: s.message, puzzle: s.puzzle };
    snapshotRef.current = next;
    setSnapshot(next);
  }, []);

  const applyOutcome = useCallback(
    (out: ReturnType<typeof update>) => {
      sessionRef.current = out.session;
      for (const event of out.events) commitJournal((j) => applyEvent(j, event));
      pushSnapshot();
    },
    [commitJournal, pushSnapshot],
  );

  // One rAF loop drives the game and paints the scene. React only re-renders for
  // phase/message changes, so the canvas never waits on the component tree.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    canvas.width = SCENE_W;
    canvas.height = SCENE_H;

    let raf = 0;
    let last = performance.now();
    let clock = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const animate = !reducedRef.current;
      clock += animate ? dt : 0;

      if (pausedRef.current) {
        inputRef.current.press = false;
      } else {
        const input = inputRef.current;
        const step = { press: input.press, holding: input.holding };
        input.press = false;
        const reel = reducedRef.current ? reducedMotionReelParams(REEL_PARAMS) : REEL_PARAMS;
        applyOutcome(update(sessionRef.current, dt, step, rng, reel));
      }

      paletteRef.current ??= readPalette();
      if (paletteRef.current && spritesRef.current) {
        drawScene({
          ctx,
          palette: paletteRef.current,
          sprites: spritesRef.current,
          session: sessionRef.current,
          reel: reducedRef.current ? reducedMotionReelParams(REEL_PARAMS) : REEL_PARAMS,
          time: clock,
          animate,
        });
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const onVisibility = () => {
      if (document.hidden) setPaused(true);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [applyOutcome, rng]);

  useEffect(() => {
    const togglePanel = (next: Exclude<Panel, null>) => setPanel((p) => (p === next ? null : next));

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      if (e.key === " ") {
        // Space belongs to the game only while it is live; panels and the
        // puzzle keep native button behaviour.
        if (panelRef.current || pausedRef.current || sessionRef.current.phase === "puzzle") return;
        e.preventDefault();
        spaceOwnedRef.current = true;
        if (e.repeat) return;
        inputRef.current.press = true;
        inputRef.current.holding = true;
        return;
      }
      const key = e.key.toLowerCase();
      if (key === "p") setPaused((p) => !p);
      else if (key === "j") togglePanel("journal");
      else if (key === "h" || key === "?") togglePanel("help");
      else if (key === "escape") setPanel(null);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key !== " ") return;
      inputRef.current.holding = false;
      if (spaceOwnedRef.current) {
        spaceOwnedRef.current = false;
        e.preventDefault();
      }
    };
    const onBlur = () => {
      inputRef.current = { press: false, holding: false };
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  const pointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || pausedRef.current) return;
    if (sessionRef.current.phase === "puzzle") return;
    inputRef.current.press = true;
    inputRef.current.holding = true;
  };
  const pointerUp = () => {
    inputRef.current.holding = false;
  };

  const togglePause = () => setPaused((p) => !p);
  const openPanel = (next: Exclude<Panel, null>) => setPanel((p) => (p === next ? null : next));

  const discovered = ITEMS.filter((item) => journal.discovered.includes(item.id)).length;
  const playing = panel === null && !paused;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Score <span className="font-semibold text-foreground tabular-nums">{journal.score}</span>
          <span className="mx-2" aria-hidden="true">·</span>
          Found <span className="font-semibold text-foreground tabular-nums">{discovered}</span> of {ITEMS.length}
          <span className="mx-2" aria-hidden="true">·</span>
          Dirty data cleaned <span className="font-semibold text-foreground tabular-nums">{journal.cleaned}</span>
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" aria-pressed={panel === "help"} onClick={() => openPanel("help")}>
            How to play
          </Button>
          <Button variant="outline" size="sm" aria-pressed={panel === "journal"} onClick={() => openPanel("journal")}>
            Journal
          </Button>
          <Button variant="outline" size="sm" aria-pressed={paused} onClick={togglePause} disabled={panel !== null}>
            {paused ? "Resume" : "Pause"}
          </Button>
        </div>
      </div>

      <div
        role="group"
        aria-label="Dock fishing pond. Press Space, or tap the water, to cast and reel."
        className="relative mx-auto w-full max-w-[800px] select-none overflow-hidden rounded-lg border border-border bg-card shadow-card"
        style={{ touchAction: "none" }}
        onPointerDown={pointerDown}
        onPointerUp={pointerUp}
        onPointerCancel={pointerUp}
        onPointerLeave={pointerUp}
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="block h-auto w-full"
          style={{ aspectRatio: `${SCENE_W} / ${SCENE_H}`, imageRendering: "pixelated" }}
        />

        {paused && panel === null && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-navy-900/70 p-6 text-center text-navy-100">
            <p className="text-2xl font-semibold">Paused</p>
            <p className="text-sm">Press P, or resume to keep fishing.</p>
            <Button
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                togglePause();
              }}
            >
              Resume
            </Button>
          </div>
        )}
      </div>

      <div className="mx-auto w-full max-w-[800px] space-y-3">
        <p aria-live="polite" className="min-h-[1.5rem] text-base text-foreground">
          {snapshot.message}
        </p>

        {snapshot.phase === "puzzle" && snapshot.puzzle && (
          <PuzzlePanel
            puzzle={snapshot.puzzle}
            onSubmit={(picked) => applyOutcome(solvePuzzle(sessionRef.current, picked))}
          />
        )}

        {panel === "help" && <HowToPanel onClose={() => setPanel(null)} />}
        {panel === "journal" && <JournalPanel journal={journal} onClose={() => setPanel(null)} />}

        {playing && (
          <p className="text-xs text-muted-foreground">
            Keys: Space casts and reels, P pauses, J opens the journal, H shows how to play.
          </p>
        )}
      </div>
    </div>
  );
}
