import { useEffect, useState } from 'react';
import { applyThemeToDOM, normalizeThemeColor } from '@/lib/themeColors';
import { useTheme } from '@/components/ui/theme-provider';

/**
 * Persisted accent-color theme (localStorage key: theme-color).
 * Automatically re-applies mode-tuned tokens when Light / Sand / Dark switches.
 */
export const useThemeColor = () => {
  const { resolvedTheme } = useTheme();
  const [currentTheme, setCurrentTheme] = useState(() =>
    normalizeThemeColor(localStorage.getItem('theme-color') || 'indigo')
  );

  useEffect(() => {
    applyThemeToDOM(currentTheme, resolvedTheme);
  }, [currentTheme, resolvedTheme]);

  const handleThemeChange = (themeId) => {
    const normalized = normalizeThemeColor(themeId);
    setCurrentTheme(normalized);
    applyThemeToDOM(normalized, resolvedTheme);
    localStorage.setItem('theme-color', normalized);
  };

  return { currentTheme, handleThemeChange };
};
