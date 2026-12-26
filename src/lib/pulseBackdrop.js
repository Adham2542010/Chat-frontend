// Palette builder for the "Pulse" chat backdrop (Shaders: MeshGradient + three soft
// light circles + WaveDistortion). The editor design is indigo; here the hues follow
// the live accent palette and theme mode, so the backdrop always matches the UI.

import { THEME_COLORS, normalizeThemeColor } from '@/lib/themeColors';

// --- OKLCH → sRGB hex (with a chroma-clamp gamut fit so every accent stays clean) ---

const oklchToLinearRgb = (l, c, h) => {
  const hr = (h * Math.PI) / 180;
  const a = c * Math.cos(hr);
  const b = c * Math.sin(hr);
  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.291485548 * b;
  const ll = l_ ** 3;
  const mm = m_ ** 3;
  const ss = s_ ** 3;
  return [
    4.0767416621 * ll - 3.3077115913 * mm + 0.2309699292 * ss,
    -1.2684380046 * ll + 2.6097574011 * mm - 0.3413193965 * ss,
    -0.0041960863 * ll - 0.7034186147 * mm + 1.707614701 * ss,
  ];
};

const inGamut = ([r, g, b]) => r >= -0.0005 && r <= 1.0005 && g >= -0.0005 && g <= 1.0005 && b >= -0.0005 && b <= 1.0005;

const encodeChannel = (value) => {
  const clamped = Math.min(1, Math.max(0, value));
  const encoded = clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * clamped ** (1 / 2.4) - 0.055;
  return Math.round(encoded * 255)
    .toString(16)
    .padStart(2, '0');
};

export const oklchToHex = (l, c, h, maxChroma = 0.37) => {
  let chroma = Math.min(c, maxChroma);
  if (!inGamut(oklchToLinearRgb(l, chroma, h))) {
    let lo = 0;
    let hi = chroma;
    for (let i = 0; i < 16; i += 1) {
      const mid = (lo + hi) / 2;
      if (inGamut(oklchToLinearRgb(l, mid, h))) lo = mid;
      else hi = mid;
    }
    chroma = lo;
  }
  const [r, g, b] = oklchToLinearRgb(l, chroma, h);
  return `#${encodeChannel(r)}${encodeChannel(g)}${encodeChannel(b)}`;
};

// --- Hue helpers ---

const normalizeHue = (h) => ((h % 360) + 360) % 360;

// Interpolate along the shortest arc between two hues.
export const mixHue = (from, to, amount) => {
  const delta = ((to - from + 540) % 360) - 180;
  return normalizeHue(from + delta * amount);
};

const parseOklch = (value, fallback) => {
  const match = /oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)/i.exec(value || '');
  if (!match) return fallback;
  return { l: Number(match[1]), c: Number(match[2]), h: Number(match[3]) };
};

// --- Palette recipes (measured from the editor design, parameterised by hue) ---

const FALLBACK_HUES = { primary: 273, bubbleEnd: 264 };

// Daylight: porcelain ground, powder-periwinkle swaths, a periwinkle bloom from the
// top-right, a cooler azure breath from the lower-left and a faint warm dawn blush.
export const buildDayPalette = (primaryHue, bubbleEndHue) => {
  const hp = normalizeHue(primaryHue);
  const hb = normalizeHue(bubbleEndHue);
  const hm = mixHue(hp, hb, 0.4);
  return {
    mode: 'day',
    stops: [
      { color: oklchToHex(0.967, 0.012, hp), position: 0 },
      { color: oklchToHex(0.897, 0.044, hm), position: 0.28 },
      { color: oklchToHex(0.955, 0.02, hb), position: 0.52 },
      { color: oklchToHex(0.864, 0.06, hm), position: 0.76 },
      { color: oklchToHex(0.977, 0.01, hb), position: 1 },
    ],
    bloom: oklchToHex(0.798, 0.096, hp),
    breath: oklchToHex(0.807, 0.081, hb),
    blush: '#f1cfe2',
  };
};

// Midnight: ink-navy ground with indigo undertows, a cobalt moon glow from the
// top-right, a deep azure tide from the lower-left and a pale lunar veil.
export const buildNightPalette = (primaryHue, bubbleEndHue) => {
  const hp = normalizeHue(primaryHue);
  const hb = normalizeHue(bubbleEndHue);
  const hm = mixHue(hp, hb, 0.4);
  return {
    mode: 'night',
    stops: [
      { color: oklchToHex(0.15, 0.025, hb), position: 0 },
      { color: oklchToHex(0.242, 0.068, hm), position: 0.28 },
      { color: oklchToHex(0.18, 0.036, hm), position: 0.52 },
      { color: oklchToHex(0.291, 0.088, hm), position: 0.76 },
      { color: oklchToHex(0.163, 0.033, hb), position: 1 },
    ],
    moon: oklchToHex(0.528, 0.195, hp),
    tide: oklchToHex(0.527, 0.17, hb),
    veil: oklchToHex(0.838, 0.08, hp),
  };
};

/**
 * Resolve the backdrop palette for the app's current accent + theme.
 * @param {string} themeColor accent id (indigo, ocean, emerald, violet, coral, amber)
 * @param {'light'|'sand'|'dark'} resolvedTheme active UI theme
 */
export const getPulsePalette = (themeColor, resolvedTheme) => {
  const accent = normalizeThemeColor(themeColor);
  const themeMode = resolvedTheme === 'dark' ? 'dark' : resolvedTheme === 'sand' ? 'sand' : 'light';
  const tokens = THEME_COLORS[accent]?.[themeMode] || {};
  const primary = parseOklch(tokens['--primary'], { h: FALLBACK_HUES.primary });
  const bubbleEnd = parseOklch(tokens['--bubble-own-end'], { h: FALLBACK_HUES.bubbleEnd });
  const builder = resolvedTheme === 'dark' ? buildNightPalette : buildDayPalette;
  return builder(primary.h, bubbleEnd.h);
};
