import { describe, expect, it } from 'vitest';
import {
  buildDayPalette,
  buildNightPalette,
  getPulsePalette,
  mixHue,
  oklchToHex,
} from '@/lib/pulseBackdrop';

const HEX_RE = /^#[0-9a-f]{6}$/i;

// Relative luminance (WCAG) of a #rrggbb colour.
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

describe('pulseBackdrop palette', () => {
  it('converts OKLCH to hex and gamut-clamps extreme chroma', () => {
    expect(oklchToHex(1, 0, 0)).toBe('#ffffff');
    expect(oklchToHex(0, 0, 0)).toBe('#000000');
    expect(oklchToHex(0.7, 9, 140)).toMatch(HEX_RE);
  });

  it('interpolates hues along the shortest arc', () => {
    expect(mixHue(18, 358, 0.5)).toBeCloseTo(8, 5);
    expect(mixHue(358, 18, 0.5)).toBeCloseTo(8, 5);
    expect(mixHue(273, 264, 0.5)).toBeCloseTo(268.5, 5);
  });

  it('reproduces the indigo editor palette closely for Daybreak', () => {
    const palette = getPulsePalette('indigo', 'light');
    expect(palette.mode).toBe('day');
    expect(palette.stops).toHaveLength(5);
    expect(palette.stops.map((s) => s.position)).toEqual([0, 0.28, 0.52, 0.76, 1]);
    // Light theme: an airy, porcelain ground with a powder-periwinkle mid tone.
    expect(luminance(palette.stops[0].color)).toBeGreaterThan(0.8);
    expect(luminance(palette.stops[3].color)).toBeGreaterThan(0.6);
    expect(luminance(palette.stops[3].color)).toBeLessThan(luminance(palette.stops[0].color));
    expect(palette.blush).toBe('#f1cfe2');
  });

  it('reproduces the indigo editor palette closely for Nocturne', () => {
    const palette = getPulsePalette('indigo', 'dark');
    expect(palette.mode).toBe('night');
    expect(palette.stops.every((s) => luminance(s.color) < 0.06)).toBe(true);
    expect(luminance(palette.moon)).toBeGreaterThan(luminance(palette.stops[3].color));
    expect(luminance(palette.tide)).toBeGreaterThan(luminance(palette.stops[1].color));
  });

  it('treats the sand theme as daylight', () => {
    expect(getPulsePalette('indigo', 'sand').mode).toBe('day');
  });

  it('derives valid, mode-appropriate palettes for every accent colour', () => {
    const accents = ['indigo', 'ocean', 'emerald', 'violet', 'coral', 'amber'];
    const dayGreens = buildDayPalette(162, 176);
    const nightGreens = buildNightPalette(162, 176);

    // Emerald hues actually shift the palette away from indigo.
    expect(dayGreens.stops[1].color).not.toBe(buildDayPalette(271, 264).stops[1].color);
    expect(nightGreens.moon).not.toBe(buildNightPalette(274, 264).moon);

    for (const accent of accents) {
      for (const theme of ['light', 'sand', 'dark']) {
        const palette = getPulsePalette(accent, theme);
        const colors = [...palette.stops.map((s) => s.color), ...Object.entries(palette).filter(([k]) => k !== 'stops' && k !== 'mode').map(([, v]) => v)];
        expect(colors.length).toBeGreaterThanOrEqual(7);
        for (const color of colors) expect(color).toMatch(HEX_RE);
        // Adaptive contrast: day stays bright, night stays deep.
        const mean = palette.stops.reduce((sum, s) => sum + luminance(s.color), 0) / palette.stops.length;
        if (palette.mode === 'day') expect(mean).toBeGreaterThan(0.55);
        else expect(mean).toBeLessThan(0.06);
      }
    }
  });
});
