import { CAST_S, type Session } from "@/game/session";
import { zoneCenter, type ReelParams } from "@/game/reel";
import { tone, type Palette, type Tone } from "./palette";

// Logical resolution. The canvas is scaled up with image-rendering: pixelated,
// so every sprite and block stays chunky at any width.
export const SCENE_W = 320;
export const SCENE_H = 200;

const HORIZON = 92;
const TIP = { x: 236, y: 74 };
const BOBBER_REST = { x: 226, y: 184 };
const FISHER_FEET = { x: 206, y: 138 };
const METER = { x: 300, y: 20, w: 8, h: 160 };
const PROGRESS = { x: 312, w: 5 };

export interface SceneSprites {
  pine?: HTMLImageElement;
  bush?: HTMLImageElement;
  dock?: HTMLImageElement;
  cloud?: HTMLImageElement;
}

export interface SceneFrame {
  ctx: CanvasRenderingContext2D;
  palette: Palette;
  sprites: SceneSprites;
  session: Session;
  reel: ReelParams;
  // Seconds of animation clock. Frozen when motion is reduced.
  time: number;
  animate: boolean;
}

// A failed sprite load leaves the image broken, and drawImage would throw every frame.
const loaded = (img?: HTMLImageElement): img is HTMLImageElement => !!img && img.complete && img.naturalWidth > 0;

function rect(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function drawFisher(f: SceneFrame) {
  const { ctx, palette: p } = f;
  const x = FISHER_FEET.x;
  const y = FISHER_FEET.y;
  rect(ctx, tone(p, "navy-800"), x - 4, y - 6, 3, 6);
  rect(ctx, tone(p, "navy-700"), x - 4, y - 6, 3, 2);
  rect(ctx, tone(p, "navy-700"), x + 1, y - 6, 3, 6);
  rect(ctx, tone(p, "blue-600"), x - 5, y - 17, 10, 11);
  rect(ctx, tone(p, "yellow-200"), x - 4, y - 25, 6, 7);
  rect(ctx, tone(p, "green-800"), x - 5, y - 28, 8, 3);
  rect(ctx, tone(p, "green-800"), x - 7, y - 25, 12, 1);
  rect(ctx, tone(p, "yellow-200"), x + 5, y - 16, 3, 3);
}

function drawRod(f: SceneFrame, bobber: { x: number; y: number }) {
  const { ctx, palette: p } = f;
  const hand = { x: FISHER_FEET.x + 6, y: FISHER_FEET.y - 14 };
  ctx.strokeStyle = tone(p, "navy-800");
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(hand.x + 0.5, hand.y + 0.5);
  ctx.lineTo(TIP.x + 0.5, TIP.y + 0.5);
  ctx.stroke();

  // The line sags toward the water so it reads as tension, not a flat stick.
  const sag = f.session.phase === "casting" ? 0 : 6;
  ctx.strokeStyle = tone(p, "navy-100");
  ctx.beginPath();
  ctx.moveTo(TIP.x + 0.5, TIP.y + 0.5);
  ctx.quadraticCurveTo((TIP.x + bobber.x) / 2 + 0.5, (TIP.y + bobber.y) / 2 + sag, bobber.x + 0.5, bobber.y + 0.5);
  ctx.stroke();
}

function bobberPosition(f: SceneFrame): { x: number; y: number } {
  const { session: s, time, animate } = f;
  const wiggle = animate ? Math.sin(time * 2.4) * 0.8 : 0;
  switch (s.phase) {
    case "casting": {
      const k = Math.min(1, 1 - s.timer / CAST_S);
      const x = TIP.x + (BOBBER_REST.x - TIP.x) * k;
      const y = TIP.y + (BOBBER_REST.y - TIP.y) * k - Math.sin(k * Math.PI) * 18;
      return { x, y };
    }
    case "waiting":
      return { x: BOBBER_REST.x, y: BOBBER_REST.y + wiggle };
    case "bite":
      return { x: BOBBER_REST.x, y: BOBBER_REST.y + 4 + (animate ? Math.sin(time * 30) * 0.6 : 0) };
    case "reeling":
      return { x: BOBBER_REST.x + wiggle, y: BOBBER_REST.y + wiggle };
    default:
      return { x: TIP.x, y: TIP.y + 2 };
  }
}

function drawBobber(f: SceneFrame, pos: { x: number; y: number }) {
  const { ctx, palette: p, session } = f;
  rect(ctx, tone(p, "navy-100"), pos.x - 1, pos.y - 4, 3, 2);
  rect(ctx, tone(p, "yellow-500"), pos.x - 1, pos.y - 2, 3, 4);
  rect(ctx, tone(p, "navy-100"), pos.x - 1, pos.y + 2, 3, 1);
  if (session.phase === "bite") {
    rect(ctx, tone(p, "yellow-400"), pos.x, pos.y - 12, 1, 5);
    rect(ctx, tone(p, "yellow-400"), pos.x, pos.y - 6, 1, 1);
  }
}

function drawMeter(f: SceneFrame) {
  const { ctx, palette: p, session: s, reel } = f;
  if (s.phase !== "reeling") return;
  const { x, y, w, h } = METER;
  rect(ctx, tone(p, "navy-900", 0.6), x - 1, y - 1, w + 2, h + 2);
  const center = zoneCenter(s.reel.t, reel);
  const top = y + (1 - (center + reel.zoneWidth / 2)) * h;
  rect(ctx, tone(p, "green-300"), x, top, w, reel.zoneWidth * h);
  const marker = y + (1 - s.reel.marker) * h;
  rect(ctx, tone(p, "yellow-400"), x - 2, marker - 1, w + 4, 3);
  rect(ctx, tone(p, "navy-900", 0.6), PROGRESS.x - 1, y - 1, PROGRESS.w + 2, h + 2);
  const fill = s.reel.progress * h;
  rect(ctx, tone(p, "green-500"), PROGRESS.x, y + h - fill, PROGRESS.w, fill);
}

export function drawScene(f: SceneFrame) {
  const { ctx, palette: p, sprites, time, animate } = f;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, SCENE_W, SCENE_H);

  const skyBands: Tone[] = ["blue-400", "blue-300", "blue-200"];
  skyBands.forEach((c, i) => rect(ctx, tone(p, c), 0, i * (HORIZON / 3), SCENE_W, Math.ceil(HORIZON / 3)));

  if (loaded(sprites.cloud)) {
    const drift = (offset: number, speed: number) => (((time * speed + offset) % (SCENE_W + 60)) + SCENE_W + 60) % (SCENE_W + 60) - 30;
    const cx = animate ? drift(0, 3) : 40;
    ctx.drawImage(sprites.cloud, Math.round(cx), 22, 46, 13);
    ctx.drawImage(sprites.cloud, Math.round(animate ? drift(150, 2) : 210), 40, 30, 9);
  }

  const waterBands: [Tone, number, number][] = [
    ["blue-500", HORIZON, 120],
    ["blue-600", 120, 160],
    ["blue-700", 160, SCENE_H],
  ];
  for (const [c, from, to] of waterBands) rect(ctx, tone(p, c), 0, from, SCENE_W, to - from);

  for (let i = 0; i < 14; i++) {
    const row = HORIZON + 6 + ((i * 29) % (SCENE_H - HORIZON - 12));
    const len = 12 + (i % 3) * 6;
    const drift = animate ? (time * (5 + (i % 3) * 2)) % SCENE_W : 0;
    const x = ((i * 67 + drift) % SCENE_W + SCENE_W) % SCENE_W;
    rect(ctx, tone(p, "blue-300", 0.7), x, row, len, 1);
  }

  // Land sits on the right; the shoreline steps diagonally toward the dock.
  for (let y = HORIZON - 4; y < SCENE_H; y++) {
    const edge = y <= HORIZON ? 290 : 290 - (y - HORIZON) * 0.5;
    rect(ctx, tone(p, y > 150 ? "green-700" : "green-500"), edge, y, SCENE_W - edge, 1);
    rect(ctx, tone(p, "yellow-700"), edge - 2, y, 2, 1);
  }

  if (loaded(sprites.pine)) ctx.drawImage(sprites.pine, 294, 52, 20, 36);
  if (loaded(sprites.bush)) ctx.drawImage(sprites.bush, 268, 84, 34, 27);
  if (loaded(sprites.dock)) ctx.drawImage(sprites.dock, 146, 112, 99, 86);

  drawFisher(f);
  const bobber = bobberPosition(f);
  drawRod(f, bobber);
  drawBobber(f, bobber);
  drawMeter(f);
}
