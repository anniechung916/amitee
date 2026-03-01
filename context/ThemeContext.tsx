import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Theme, ThemeName, themes, defaultTheme } from "@/constants/themes";
import { STORAGE_KEYS } from "@/constants/config";

interface ThemeContextValue {
  theme: Theme;
  themeName: ThemeName;
  setTheme: (name: ThemeName) => Promise<void>;
  isLoaded: boolean;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: themes[defaultTheme],
  themeName: defaultTheme,
  setTheme: async () => {},
  isLoaded: false,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeName, setThemeName] = useState<ThemeName>(defaultTheme);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEYS.THEME)
      .then((stored) => {
        if (stored === "coquette" || stored === "y2k") {
          setThemeName(stored);
        }
      })
      .finally(() => setIsLoaded(true));
  }, []);

  const setTheme = useCallback(async (name: ThemeName) => {
    setThemeName(name);
    await AsyncStorage.setItem(STORAGE_KEYS.THEME, name);
  }, []);

  return (
    <ThemeContext.Provider
      value={{ theme: themes[themeName], themeName, setTheme, isLoaded }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useThemeContext() {
  return useContext(ThemeContext);
}
