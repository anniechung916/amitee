import { useThemeContext } from "@/context/ThemeContext";

/** Convenience hook — returns the active theme object directly. */
export function useTheme() {
  const { theme } = useThemeContext();
  return theme;
}

export { useThemeContext };
