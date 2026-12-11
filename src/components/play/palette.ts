// Brand tokens are HSL triples in index.css. The canvas reads them at mount so
// the scene follows the same ramps as the rest of the site, with no hex in code.
export const TONES = [
  "blue-200",
  "blue-300",
  "blue-400",
  "blue-500",
  "blue-600",
  "blue-700",
  "green-300",
  "green-400",
  "green-500",
  "green-700",
  "green-800",
  "yellow-200",
  "yellow-400",
  "yellow-500",
  "yellow-700",
  "navy-100",
  "navy-700",
  "navy-800",
  "navy-900",
] as const;

export type Tone = (typeof TONES)[number];
export type Palette = Record<Tone, string>;

export function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement);
  const out = {} as Palette;
  for (const tone of TONES) out[tone] = style.getPropertyValue(`--${tone}`).trim();
  return out;
}

export const tone = (palette: Palette, name: Tone, alpha = 1): string =>
  alpha === 1 ? `hsl(${palette[name]})` : `hsl(${palette[name]} / ${alpha})`;
