// Single source of truth for curated accent palettes across Light, Sand, and Dark modes.
export const LEGACY_THEME_MAP = {
  blue: 'indigo',
  purple: 'violet',
  rose: 'coral',
  orange: 'amber',
  green: 'emerald',
  pink: 'coral',
};

export const THEME_PALETTES = [
  {
    id: 'indigo',
    label: 'Indigo',
    nameKey: 'settings.colors.indigo',
    swatch: '#4f46e5',
    swatchGradient: 'linear-gradient(135deg, #4f46e5 0%, #6366f1 100%)',
  },
  {
    id: 'ocean',
    label: 'Ocean',
    nameKey: 'settings.colors.ocean',
    swatch: '#0284c7',
    swatchGradient: 'linear-gradient(135deg, #0284c7 0%, #0ea5e9 100%)',
  },
  {
    id: 'emerald',
    label: 'Emerald',
    nameKey: 'settings.colors.emerald',
    swatch: '#059669',
    swatchGradient: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
  },
  {
    id: 'violet',
    label: 'Violet',
    nameKey: 'settings.colors.violet',
    swatch: '#7c3aed',
    swatchGradient: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
  },
  {
    id: 'coral',
    label: 'Coral',
    nameKey: 'settings.colors.coral',
    swatch: '#e11d48',
    swatchGradient: 'linear-gradient(135deg, #e11d48 0%, #fb7185 100%)',
  },
  {
    id: 'amber',
    label: 'Amber',
    nameKey: 'settings.colors.amber',
    swatch: '#d97706',
    swatchGradient: 'linear-gradient(135deg, #d97706 0%, #f59e0b 100%)',
  },
];

export const THEME_COLORS = {
  indigo: {
    light: {
      '--primary': 'oklch(0.511 0.218 273)',
      '--primary-foreground': 'oklch(0.99 0.005 273)',
      '--primary-soft': 'oklch(0.955 0.025 273)',
      '--primary-soft-foreground': 'oklch(0.42 0.19 273)',
      '--bubble-own': 'oklch(0.511 0.218 273)',
      '--bubble-own-end': 'oklch(0.56 0.20 264)',
      '--bubble-own-foreground': 'oklch(0.99 0.005 273)',
      '--ring': 'oklch(0.58 0.19 273)',
      '--sidebar-primary': 'oklch(0.511 0.218 273)',
      '--sidebar-ring': 'oklch(0.58 0.19 273)',
    },
    sand: {
      '--primary': 'oklch(0.49 0.19 272)',
      '--primary-foreground': 'oklch(0.985 0.008 90)',
      '--primary-soft': 'oklch(0.935 0.028 272)',
      '--primary-soft-foreground': 'oklch(0.39 0.17 272)',
      '--bubble-own': 'oklch(0.49 0.19 272)',
      '--bubble-own-end': 'oklch(0.54 0.18 263)',
      '--bubble-own-foreground': 'oklch(0.985 0.008 90)',
      '--ring': 'oklch(0.56 0.17 272)',
      '--sidebar-primary': 'oklch(0.49 0.19 272)',
      '--sidebar-ring': 'oklch(0.56 0.17 272)',
    },
    dark: {
      '--primary': 'oklch(0.64 0.19 274)',
      '--primary-foreground': 'oklch(0.99 0.005 274)',
      '--primary-soft': 'oklch(0.28 0.07 274)',
      '--primary-soft-foreground': 'oklch(0.86 0.08 274)',
      '--bubble-own': 'oklch(0.52 0.20 274)',
      '--bubble-own-end': 'oklch(0.58 0.19 264)',
      '--bubble-own-foreground': 'oklch(0.99 0.005 274)',
      '--ring': 'oklch(0.64 0.19 274)',
      '--sidebar-primary': 'oklch(0.64 0.19 274)',
      '--sidebar-ring': 'oklch(0.64 0.19 274)',
    },
  },
  ocean: {
    light: {
      '--primary': 'oklch(0.555 0.145 236)',
      '--primary-foreground': 'oklch(0.99 0.005 236)',
      '--primary-soft': 'oklch(0.955 0.025 232)',
      '--primary-soft-foreground': 'oklch(0.42 0.13 236)',
      '--bubble-own': 'oklch(0.555 0.145 236)',
      '--bubble-own-end': 'oklch(0.60 0.13 220)',
      '--bubble-own-foreground': 'oklch(0.99 0.005 236)',
      '--ring': 'oklch(0.62 0.13 236)',
      '--sidebar-primary': 'oklch(0.555 0.145 236)',
      '--sidebar-ring': 'oklch(0.62 0.13 236)',
    },
    sand: {
      '--primary': 'oklch(0.52 0.13 236)',
      '--primary-foreground': 'oklch(0.985 0.008 90)',
      '--primary-soft': 'oklch(0.935 0.025 232)',
      '--primary-soft-foreground': 'oklch(0.39 0.12 236)',
      '--bubble-own': 'oklch(0.52 0.13 236)',
      '--bubble-own-end': 'oklch(0.56 0.12 220)',
      '--bubble-own-foreground': 'oklch(0.985 0.008 90)',
      '--ring': 'oklch(0.58 0.12 236)',
      '--sidebar-primary': 'oklch(0.52 0.13 236)',
      '--sidebar-ring': 'oklch(0.58 0.12 236)',
    },
    dark: {
      '--primary': 'oklch(0.67 0.14 232)',
      '--primary-foreground': 'oklch(0.14 0.02 232)',
      '--primary-soft': 'oklch(0.28 0.055 232)',
      '--primary-soft-foreground': 'oklch(0.86 0.07 232)',
      '--bubble-own': 'oklch(0.53 0.135 236)',
      '--bubble-own-end': 'oklch(0.58 0.125 220)',
      '--bubble-own-foreground': 'oklch(0.99 0.005 232)',
      '--ring': 'oklch(0.67 0.14 232)',
      '--sidebar-primary': 'oklch(0.67 0.14 232)',
      '--sidebar-ring': 'oklch(0.67 0.14 232)',
    },
  },
  emerald: {
    light: {
      '--primary': 'oklch(0.555 0.145 162)',
      '--primary-foreground': 'oklch(0.99 0.005 162)',
      '--primary-soft': 'oklch(0.955 0.028 162)',
      '--primary-soft-foreground': 'oklch(0.41 0.125 162)',
      '--bubble-own': 'oklch(0.54 0.14 162)',
      '--bubble-own-end': 'oklch(0.58 0.13 176)',
      '--bubble-own-foreground': 'oklch(0.99 0.005 162)',
      '--ring': 'oklch(0.62 0.13 162)',
      '--sidebar-primary': 'oklch(0.555 0.145 162)',
      '--sidebar-ring': 'oklch(0.62 0.13 162)',
    },
    sand: {
      '--primary': 'oklch(0.51 0.125 162)',
      '--primary-foreground': 'oklch(0.985 0.008 90)',
      '--primary-soft': 'oklch(0.935 0.028 162)',
      '--primary-soft-foreground': 'oklch(0.38 0.115 162)',
      '--bubble-own': 'oklch(0.51 0.125 162)',
      '--bubble-own-end': 'oklch(0.55 0.115 176)',
      '--bubble-own-foreground': 'oklch(0.985 0.008 90)',
      '--ring': 'oklch(0.57 0.115 162)',
      '--sidebar-primary': 'oklch(0.51 0.125 162)',
      '--sidebar-ring': 'oklch(0.57 0.115 162)',
    },
    dark: {
      '--primary': 'oklch(0.69 0.145 162)',
      '--primary-foreground': 'oklch(0.14 0.02 162)',
      '--primary-soft': 'oklch(0.28 0.05 162)',
      '--primary-soft-foreground': 'oklch(0.86 0.075 162)',
      '--bubble-own': 'oklch(0.51 0.13 162)',
      '--bubble-own-end': 'oklch(0.55 0.12 176)',
      '--bubble-own-foreground': 'oklch(0.99 0.005 162)',
      '--ring': 'oklch(0.69 0.145 162)',
      '--sidebar-primary': 'oklch(0.69 0.145 162)',
      '--sidebar-ring': 'oklch(0.69 0.145 162)',
    },
  },
  violet: {
    light: {
      '--primary': 'oklch(0.535 0.22 296)',
      '--primary-foreground': 'oklch(0.99 0.005 296)',
      '--primary-soft': 'oklch(0.955 0.028 296)',
      '--primary-soft-foreground': 'oklch(0.43 0.20 296)',
      '--bubble-own': 'oklch(0.535 0.22 296)',
      '--bubble-own-end': 'oklch(0.58 0.21 312)',
      '--bubble-own-foreground': 'oklch(0.99 0.005 296)',
      '--ring': 'oklch(0.61 0.19 296)',
      '--sidebar-primary': 'oklch(0.535 0.22 296)',
      '--sidebar-ring': 'oklch(0.61 0.19 296)',
    },
    sand: {
      '--primary': 'oklch(0.50 0.20 296)',
      '--primary-foreground': 'oklch(0.985 0.008 90)',
      '--primary-soft': 'oklch(0.935 0.028 296)',
      '--primary-soft-foreground': 'oklch(0.40 0.18 296)',
      '--bubble-own': 'oklch(0.50 0.20 296)',
      '--bubble-own-end': 'oklch(0.55 0.19 312)',
      '--bubble-own-foreground': 'oklch(0.985 0.008 90)',
      '--ring': 'oklch(0.57 0.18 296)',
      '--sidebar-primary': 'oklch(0.50 0.20 296)',
      '--sidebar-ring': 'oklch(0.57 0.18 296)',
    },
    dark: {
      '--primary': 'oklch(0.67 0.19 296)',
      '--primary-foreground': 'oklch(0.99 0.005 296)',
      '--primary-soft': 'oklch(0.28 0.065 296)',
      '--primary-soft-foreground': 'oklch(0.86 0.08 296)',
      '--bubble-own': 'oklch(0.53 0.205 296)',
      '--bubble-own-end': 'oklch(0.58 0.19 312)',
      '--bubble-own-foreground': 'oklch(0.99 0.005 296)',
      '--ring': 'oklch(0.67 0.19 296)',
      '--sidebar-primary': 'oklch(0.67 0.19 296)',
      '--sidebar-ring': 'oklch(0.67 0.19 296)',
    },
  },
  coral: {
    light: {
      '--primary': 'oklch(0.575 0.205 18)',
      '--primary-foreground': 'oklch(0.99 0.005 18)',
      '--primary-soft': 'oklch(0.958 0.024 18)',
      '--primary-soft-foreground': 'oklch(0.45 0.18 18)',
      '--bubble-own': 'oklch(0.575 0.205 18)',
      '--bubble-own-end': 'oklch(0.62 0.185 358)',
      '--bubble-own-foreground': 'oklch(0.99 0.005 18)',
      '--ring': 'oklch(0.64 0.18 18)',
      '--sidebar-primary': 'oklch(0.575 0.205 18)',
      '--sidebar-ring': 'oklch(0.64 0.18 18)',
    },
    sand: {
      '--primary': 'oklch(0.54 0.185 20)',
      '--primary-foreground': 'oklch(0.985 0.008 90)',
      '--primary-soft': 'oklch(0.935 0.025 20)',
      '--primary-soft-foreground': 'oklch(0.43 0.165 20)',
      '--bubble-own': 'oklch(0.54 0.185 20)',
      '--bubble-own-end': 'oklch(0.59 0.17 2)',
      '--bubble-own-foreground': 'oklch(0.985 0.008 90)',
      '--ring': 'oklch(0.60 0.165 20)',
      '--sidebar-primary': 'oklch(0.54 0.185 20)',
      '--sidebar-ring': 'oklch(0.60 0.165 20)',
    },
    dark: {
      '--primary': 'oklch(0.67 0.185 18)',
      '--primary-foreground': 'oklch(0.99 0.005 18)',
      '--primary-soft': 'oklch(0.285 0.065 18)',
      '--primary-soft-foreground': 'oklch(0.87 0.08 18)',
      '--bubble-own': 'oklch(0.555 0.195 18)',
      '--bubble-own-end': 'oklch(0.60 0.18 358)',
      '--bubble-own-foreground': 'oklch(0.99 0.005 18)',
      '--ring': 'oklch(0.67 0.185 18)',
      '--sidebar-primary': 'oklch(0.67 0.185 18)',
      '--sidebar-ring': 'oklch(0.67 0.185 18)',
    },
  },
  amber: {
    light: {
      '--primary': 'oklch(0.60 0.165 62)',
      '--primary-foreground': 'oklch(0.99 0.008 62)',
      '--primary-soft': 'oklch(0.96 0.032 76)',
      '--primary-soft-foreground': 'oklch(0.45 0.14 58)',
      '--bubble-own': 'oklch(0.58 0.16 58)',
      '--bubble-own-end': 'oklch(0.64 0.165 44)',
      '--bubble-own-foreground': 'oklch(0.99 0.008 62)',
      '--ring': 'oklch(0.67 0.15 62)',
      '--sidebar-primary': 'oklch(0.60 0.165 62)',
      '--sidebar-ring': 'oklch(0.67 0.15 62)',
    },
    sand: {
      '--primary': 'oklch(0.56 0.15 58)',
      '--primary-foreground': 'oklch(0.985 0.008 90)',
      '--primary-soft': 'oklch(0.935 0.035 74)',
      '--primary-soft-foreground': 'oklch(0.42 0.13 54)',
      '--bubble-own': 'oklch(0.55 0.15 55)',
      '--bubble-own-end': 'oklch(0.60 0.15 42)',
      '--bubble-own-foreground': 'oklch(0.985 0.008 90)',
      '--ring': 'oklch(0.62 0.14 58)',
      '--sidebar-primary': 'oklch(0.56 0.15 58)',
      '--sidebar-ring': 'oklch(0.62 0.14 58)',
    },
    dark: {
      '--primary': 'oklch(0.74 0.155 68)',
      '--primary-foreground': 'oklch(0.18 0.03 68)',
      '--primary-soft': 'oklch(0.29 0.055 64)',
      '--primary-soft-foreground': 'oklch(0.88 0.075 72)',
      '--bubble-own': 'oklch(0.56 0.15 56)',
      '--bubble-own-end': 'oklch(0.62 0.155 42)',
      '--bubble-own-foreground': 'oklch(0.99 0.008 62)',
      '--ring': 'oklch(0.74 0.155 68)',
      '--sidebar-primary': 'oklch(0.74 0.155 68)',
      '--sidebar-ring': 'oklch(0.74 0.155 68)',
    },
  },
};

export const normalizeThemeColor = (themeId) => {
  if (!themeId) return 'indigo';
  if (THEME_COLORS[themeId]) return themeId;
  return LEGACY_THEME_MAP[themeId] || 'indigo';
};

export const getCurrentMode = () => {
  if (typeof document === 'undefined') return 'light';
  const root = document.documentElement;
  if (root.classList.contains('dark')) return 'dark';
  if (root.classList.contains('sand')) return 'sand';
  return 'light';
};

export const applyThemeToDOM = (themeId, mode) => {
  if (typeof document === 'undefined') return;
  const resolvedId = normalizeThemeColor(themeId);
  const resolvedMode = mode || getCurrentMode();
  const palette = THEME_COLORS[resolvedId] || THEME_COLORS.indigo;
  const themeVars = palette[resolvedMode] || palette.light;
  const root = document.documentElement;

  Object.entries(themeVars).forEach(([key, value]) => {
    root.style.setProperty(key, value);
  });
};
