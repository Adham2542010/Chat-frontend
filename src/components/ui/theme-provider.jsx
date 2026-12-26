import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { applyThemeToDOM, normalizeThemeColor } from "@/lib/themeColors";

const ThemeProviderContext = createContext({
  theme: "light",
  resolvedTheme: "light",
  setTheme: () => null,
});

const getSystemTheme = () => {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

const THEME_META_COLOR = {
  light: "#f7f8fb",
  sand: "#f6f2eb",
  dark: "#0c111b",
};

export function ThemeProvider({
  children,
  defaultTheme = "light",
  storageKey = "chat-app-ui-theme",
  ...props
}) {
  const [theme, setThemeState] = useState(
    () => localStorage.getItem(storageKey) || defaultTheme
  );
  const [systemTheme, setSystemTheme] = useState(getSystemTheme);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e) => setSystemTheme(e.matches ? "dark" : "light");
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  const resolvedTheme = theme === "system" ? systemTheme : (["light", "sand", "dark"].includes(theme) ? theme : "light");

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove("light", "sand", "dark");
    root.classList.add(resolvedTheme);

    // Update browser chrome theme color
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", THEME_META_COLOR[resolvedModeSafe(resolvedTheme)]);
    }

    // Re-apply persisted accent palette for the new mode
    const savedColor = normalizeThemeColor(localStorage.getItem("theme-color") || "indigo");
    applyThemeToDOM(savedColor, resolvedTheme);
  }, [resolvedTheme]);

  const value = useMemo(
    () => ({
      theme,
      resolvedTheme,
      setTheme: (nextTheme) => {
        localStorage.setItem(storageKey, nextTheme);
        setThemeState(nextTheme);
      },
    }),
    [theme, resolvedTheme, storageKey]
  );

  return (
    <ThemeProviderContext.Provider {...props} value={value}>
      {children}
    </ThemeProviderContext.Provider>
  );
}

function resolvedModeSafe(mode) {
  return THEME_META_COLOR[mode] ? mode : "light";
}

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => {
  const context = useContext(ThemeProviderContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};
