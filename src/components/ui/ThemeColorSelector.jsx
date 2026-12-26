import React from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { THEME_PALETTES, normalizeThemeColor } from '@/lib/themeColors';

const ThemeColorSelector = ({ currentTheme, onThemeChange }) => {
  const { t } = useTranslation();
  const activeId = normalizeThemeColor(currentTheme);

  return (
    <div className="grid grid-cols-3 gap-2.5">
      {THEME_PALETTES.map((palette) => {
        const isActive = activeId === palette.id;
        return (
          <motion.button
            key={palette.id}
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => onThemeChange(palette.id)}
            className={`group relative flex flex-col items-center gap-2 rounded-2xl border p-3 transition-all cursor-pointer ${
              isActive
                ? 'border-primary bg-primary-soft/60 shadow-sm ring-2 ring-primary/20'
                : 'border-border bg-card hover:border-primary/40 hover:bg-accent/50'
            }`}
          >
            <span
              className="relative flex h-9 w-9 items-center justify-center rounded-full shadow-sm transition-transform duration-200 group-hover:scale-105"
              style={{ background: palette.swatchGradient }}
            >
              {isActive && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 28 }}
                >
                  <Check className="h-4 w-4 text-white stroke-[3]" />
                </motion.span>
              )}
            </span>
            <span className={`text-xs font-medium ${isActive ? 'text-primary-soft-foreground' : 'text-foreground'}`}>
              {t(palette.nameKey, palette.label)}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
};

export default ThemeColorSelector;
