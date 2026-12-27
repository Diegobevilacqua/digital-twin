import { useTheme } from "../theme/theme";
import { MoonIcon, SunIcon } from "./icons";

/** A toggle for dark mode. The icon shows the theme it switches to. */
export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label="Dark mode"
      aria-pressed={isDark}
      aria-describedby="theme-tooltip"
      onClick={toggleTheme}
    >
      {isDark ? <SunIcon /> : <MoonIcon />}
      <span id="theme-tooltip" className="tooltip" role="tooltip">
        Switch to {isDark ? "light" : "dark"} mode
      </span>
    </button>
  );
}
