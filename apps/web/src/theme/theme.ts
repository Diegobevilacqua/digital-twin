import { createContext, useContext } from "react";

export type Theme = "light" | "dark";

/** The inline script in index.html reads the same key before the page renders. */
export const THEME_STORAGE_KEY = "theme";

const darkSchemeQuery = "(prefers-color-scheme: dark)";

function isTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark";
}

// Storage throws when the browser blocks it, as some private windows do, and
// when it's full. The theme then lasts only until the page is reloaded.

/** The theme the visitor chose, or null if they never chose one. */
export function readSavedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(value) ? value : null;
  } catch {
    return null;
  }
}

export function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Nothing to do: the theme still applies to this visit.
  }
}

export function getSystemTheme(): Theme {
  return matchMedia(darkSchemeQuery).matches ? "dark" : "light";
}

/** Calls back when the operating system switches theme. Returns the unsubscribe function. */
export function watchSystemTheme(onChange: (theme: Theme) => void): () => void {
  const query = matchMedia(darkSchemeQuery);
  const handleChange = (event: MediaQueryListEvent) => onChange(event.matches ? "dark" : "light");
  query.addEventListener("change", handleChange);
  return () => query.removeEventListener("change", handleChange);
}

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (value === null) {
    throw new Error("useTheme must be used inside ThemeProvider.");
  }
  return value;
}
