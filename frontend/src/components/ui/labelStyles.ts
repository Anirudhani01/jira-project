import type { CSSProperties } from 'react';

const DARK_TEXT = '#172033';
const LIGHT_TEXT = '#ffffff';

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!match?.[1]) return null;
  const digits =
    match[1].length === 3
      ? match[1]
          .split('')
          .map((d) => d + d)
          .join('')
      : match[1];
  const [r, g, b] = [0, 2, 4].map((i) => channel(parseInt(digits.slice(i, i + 2), 16)));
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

function contrast(a: number, b: number): number {
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

/** White or dark text, whichever reads better on a label's colour (labels can be any colour). */
export function labelTextColor(color: string): string {
  const bg = luminance(color);
  if (bg === null) return DARK_TEXT;
  const dark = luminance(DARK_TEXT) ?? 0;
  return contrast(bg, 1) >= contrast(bg, dark) ? LIGHT_TEXT : DARK_TEXT;
}

const MIN_CONTRAST = 4.5;

function parseHex(hex: string): [number, number, number] | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!match?.[1]) return null;
  const d =
    match[1].length === 3
      ? match[1]
          .split('')
          .map((c) => c + c)
          .join('')
      : match[1];
  return [0, 2, 4].map((i) => parseInt(d.slice(i, i + 2), 16)) as [number, number, number];
}

function toHex(rgb: [number, number, number]): string {
  return `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
}

/** The label colour itself when white or dark text reaches 4.5:1 on it; otherwise the same hue
 * darkened just enough for white text to reach 4.5:1 (mid-tones such as teal pass with neither). */
export function labelBackground(color: string): string | null {
  const rgb = parseHex(color);
  const bg = luminance(color);
  if (!rgb || bg === null) return null;
  const dark = luminance(DARK_TEXT) ?? 0;
  if (Math.max(contrast(bg, 1), contrast(bg, dark)) >= MIN_CONTRAST) return toHex(rgb);
  for (let step = 1; step <= 20; step += 1) {
    const shaded = toHex(rgb.map((v) => v * (1 - step * 0.04)) as [number, number, number]);
    if (contrast(luminance(shaded) ?? 0, 1) >= MIN_CONTRAST) return shaded;
  }
  return '#000000';
}

/** A solid "bright" label chip in the label's own colour, always readable (at least 4.5:1).
 * Unknown colours fall back to a neutral chip. */
export function labelChipStyle(color: string): CSSProperties {
  const background = labelBackground(color);
  if (background === null) {
    return { backgroundColor: 'var(--surface-2)', color: 'var(--fg)' };
  }
  return { backgroundColor: background, color: labelTextColor(background) };
}
