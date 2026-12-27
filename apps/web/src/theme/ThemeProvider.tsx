import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { flushSync } from "react-dom";
import {
  ThemeContext,
  getSystemTheme,
  readSavedTheme,
  saveTheme,
  watchSystemTheme,
  type Theme,
} from "./theme";

/** The only place that sets the theme on the page. Components read and change it with useTheme. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [savedTheme, setSavedTheme] = useState(readSavedTheme);
  const [systemTheme, setSystemTheme] = useState(getSystemTheme);
  const theme: Theme = savedTheme ?? systemTheme;

  // Follows the operating system only until the visitor picks a theme.
  useEffect(() => {
    if (savedTheme !== null) {
      return undefined;
    }
    return watchSystemTheme(setSystemTheme);
  }, [savedTheme]);

  // index.html already set the first value. This keeps it in step afterwards.
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggleTheme = useCallback(() => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    saveTheme(next);

    // A short cross-fade, which also covers the page's gradient. Colors can't
    // animate between gradients.
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || !("startViewTransition" in document)) {
      setSavedTheme(next);
      return;
    }
    // The page must change inside the callback, so React renders it right away.
    document.startViewTransition(() => flushSync(() => setSavedTheme(next)));
  }, [theme]);

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);

  return <ThemeContext value={value}>{children}</ThemeContext>;
}
