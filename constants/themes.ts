// ─────────────────────────────────────────────────────────────
//  Amifée Design System — Theme Tokens
//  Two themes: "coquette" (default) and "y2k"
// ─────────────────────────────────────────────────────────────

export type ThemeName = "coquette" | "y2k";

export interface ColorPalette {
  // Backgrounds
  background: string;
  backgroundSecondary: string;
  backgroundTertiary: string;
  surface: string;
  surfaceElevated: string;

  // Closet aesthetic bg
  closetShelf: string;

  // Text
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  textOnAccent: string;
  textOnDark: string;

  // Brand / accent
  accent: string;
  accentLight: string;
  accentDark: string;
  accentMuted: string;

  // Status
  success: string;
  warning: string;
  error: string;
  info: string;

  // Border / divider
  border: string;
  borderLight: string;
  divider: string;

  // Card
  cardBackground: string;
  cardShadow: string;

  // Tab bar
  tabBarBackground: string;
  tabBarActive: string;
  tabBarInactive: string;

  // Chat bubbles
  bubbleUser: string;
  bubbleAssistant: string;
  bubbleUserText: string;
  bubbleAssistantText: string;

  // Overlay / modal
  overlay: string;
  modalBackground: string;

  // Cartoon item card
  cartoonCardBg: string;
  cartoonCardBorder: string;
  cartoonCardShadow: string;

  // Input
  inputBackground: string;
  inputBorder: string;
  inputPlaceholder: string;

  // Button states
  buttonPrimary: string;
  buttonPrimaryText: string;
  buttonSecondary: string;
  buttonSecondaryText: string;
  buttonDisabled: string;
  buttonDisabledText: string;
}

export interface TypographySystem {
  displayFont: string;
  displayFontItalic?: string;
  bodyFont: string;
  monoFont: string;

  // Scale (sp)
  size: {
    xs: number;     // 11
    sm: number;     // 13
    base: number;   // 15
    md: number;     // 17
    lg: number;     // 20
    xl: number;     // 24
    "2xl": number;  // 30
    "3xl": number;  // 36
    "4xl": number;  // 48
  };

  // Line heights
  lineHeight: {
    tight: number;
    normal: number;
    relaxed: number;
  };

  // Letter spacing
  tracking: {
    tight: number;
    normal: number;
    wide: number;
    wider: number;
  };

  // Font weights (as string for RN)
  weight: {
    light: "300";
    regular: "400";
    medium: "500";
    semibold: "600";
    bold: "700";
    extrabold: "800";
    black: "900";
  };
}

export interface SpacingSystem {
  0: number;
  0.5: number;
  1: number;
  2: number;
  3: number;
  4: number;
  5: number;
  6: number;
  7: number;
  8: number;
  10: number;
  12: number;
  14: number;
  16: number;
  20: number;
  24: number;
}

export interface BorderRadiusSystem {
  none: number;
  sm: number;
  md: number;
  lg: number;
  xl: number;
  "2xl": number;
  "3xl": number;
  full: number;

  // Cartoon-specific
  cartoon: number;
  cartoonCard: number;
}

export interface ShadowSystem {
  none: object;
  sm: object;
  md: object;
  lg: object;
  xl: object;
  cartoon: object;
}

export interface AnimationSystem {
  fast: number;     // 150ms
  normal: number;   // 250ms
  slow: number;     // 400ms
  spring: {
    damping: number;
    stiffness: number;
    mass: number;
  };
}

export interface Theme {
  name: ThemeName;
  colors: ColorPalette;
  typography: TypographySystem;
  spacing: SpacingSystem;
  borderRadius: BorderRadiusSystem;
  shadows: ShadowSystem;
  animation: AnimationSystem;
  // Decorative accents specific to each theme
  decorative: {
    primaryAccentSvg: string;   // "bow" | "butterfly"
    dividerStyle: string;       // "lace" | "holographic"
    sparkleEmoji: string;
    tagline: string;
  };
}

// ─── Shared systems (same across both themes) ─────────────────

const spacing: SpacingSystem = {
  0: 0,
  0.5: 2,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  10: 40,
  12: 48,
  14: 56,
  16: 64,
  20: 80,
  24: 96,
};

const typographyBase = {
  size: {
    xs: 11,
    sm: 13,
    base: 15,
    md: 17,
    lg: 20,
    xl: 24,
    "2xl": 30,
    "3xl": 36,
    "4xl": 48,
  } as const,
  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
  },
  tracking: {
    tight: -0.5,
    normal: 0,
    wide: 0.5,
    wider: 1.0,
  },
  weight: {
    light: "300" as const,
    regular: "400" as const,
    medium: "500" as const,
    semibold: "600" as const,
    bold: "700" as const,
    extrabold: "800" as const,
    black: "900" as const,
  },
};

const borderRadiusBase: BorderRadiusSystem = {
  none: 0,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  "2xl": 24,
  "3xl": 32,
  full: 9999,
  cartoon: 20,
  cartoonCard: 24,
};

const animationBase: AnimationSystem = {
  fast: 150,
  normal: 250,
  slow: 400,
  spring: {
    damping: 18,
    stiffness: 200,
    mass: 1,
  },
};

// ─── COQUETTE THEME ───────────────────────────────────────────

const coquetteColors: ColorPalette = {
  // Backgrounds
  background: "#FFF0F5",          // lavender blush
  backgroundSecondary: "#FFE4EE",
  backgroundTertiary: "#FADADD",
  surface: "#FFFFFF",
  surfaceElevated: "#FFEEF4",

  // Closet shelf — soft pink wooden shelf
  closetShelf: "#F9D5E0",

  // Text
  textPrimary: "#3D1A24",         // deep berry
  textSecondary: "#8B4A5E",       // dusty rose
  textTertiary: "#C08090",
  textOnAccent: "#FFFFFF",
  textOnDark: "#FFF0F5",

  // Accent
  accent: "#FF69B4",              // hot pink
  accentLight: "#FFB6C1",         // light pink
  accentDark: "#E0407A",
  accentMuted: "#FFC0CB",         // pink

  // Status
  success: "#7BC47F",
  warning: "#FFD166",
  error: "#FF6B6B",
  info: "#7EB8F7",

  // Border / divider
  border: "#F4C2CE",
  borderLight: "#FAE0E7",
  divider: "#F4C2CE",

  // Card
  cardBackground: "#FFFFFF",
  cardShadow: "rgba(255, 105, 180, 0.15)",

  // Tab bar
  tabBarBackground: "#FFF0F5",
  tabBarActive: "#FF69B4",
  tabBarInactive: "#D4889A",

  // Chat bubbles
  bubbleUser: "#FF69B4",
  bubbleAssistant: "#FFFFFF",
  bubbleUserText: "#FFFFFF",
  bubbleAssistantText: "#3D1A24",

  // Overlay / modal
  overlay: "rgba(61, 26, 36, 0.45)",
  modalBackground: "#FFFFFF",

  // Cartoon item card
  cartoonCardBg: "#FFFFFF",
  cartoonCardBorder: "#FFB6C1",
  cartoonCardShadow: "rgba(255, 105, 180, 0.2)",

  // Input
  inputBackground: "#FFFFFF",
  inputBorder: "#F4C2CE",
  inputPlaceholder: "#C08090",

  // Buttons
  buttonPrimary: "#FF69B4",
  buttonPrimaryText: "#FFFFFF",
  buttonSecondary: "#FFF0F5",
  buttonSecondaryText: "#FF69B4",
  buttonDisabled: "#F4C2CE",
  buttonDisabledText: "#C08090",
};

const coquetteShadows: ShadowSystem = {
  none: {},
  sm: {
    shadowColor: "#FF69B4",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: "#FF69B4",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: "#FF69B4",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 8,
  },
  xl: {
    shadowColor: "#E0407A",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 12,
  },
  cartoon: {
    shadowColor: "#FF69B4",
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 0,
    elevation: 4,
  },
};

export const coquetteTheme: Theme = {
  name: "coquette",
  colors: coquetteColors,
  typography: {
    ...typographyBase,
    displayFont: "PlayfairDisplay_400Regular",
    displayFontItalic: "PlayfairDisplay_400Regular_Italic",
    bodyFont: "DMSans_400Regular",
    monoFont: "SpaceMono_400Regular",
  },
  spacing,
  borderRadius: borderRadiusBase,
  shadows: coquetteShadows,
  animation: animationBase,
  decorative: {
    primaryAccentSvg: "bow",
    dividerStyle: "lace",
    sparkleEmoji: "🎀",
    tagline: "your AI best friend in fashion 🎀",
  },
};

// ─── Y2K THEME ────────────────────────────────────────────────

const y2kColors: ColorPalette = {
  // Backgrounds — dark iridescent locker aesthetic
  background: "#0A0A0F",
  backgroundSecondary: "#12121A",
  backgroundTertiary: "#1A1A25",
  surface: "#1E1E2E",
  surfaceElevated: "#252535",

  // Closet shelf — iridescent locker
  closetShelf: "#1A1A28",

  // Text
  textPrimary: "#F0F0FF",
  textSecondary: "#B0B0CC",
  textTertiary: "#7070A0",
  textOnAccent: "#0A0A0F",
  textOnDark: "#F0F0FF",

  // Accent — magenta primary, cyan secondary
  accent: "#FF00FF",              // magenta
  accentLight: "#FF80FF",
  accentDark: "#CC00CC",
  accentMuted: "#00FFFF",         // cyan as secondary

  // Status
  success: "#00FF88",
  warning: "#FFD700",
  error: "#FF3366",
  info: "#00FFFF",

  // Border / divider
  border: "#3A1A3A",
  borderLight: "#2A2A40",
  divider: "rgba(255, 0, 255, 0.3)",

  // Card
  cardBackground: "#1E1E2E",
  cardShadow: "rgba(255, 0, 255, 0.25)",

  // Tab bar
  tabBarBackground: "#0A0A0F",
  tabBarActive: "#FF00FF",
  tabBarInactive: "#5A3A5A",

  // Chat bubbles
  bubbleUser: "#FF00FF",
  bubbleAssistant: "#1E1E2E",
  bubbleUserText: "#0A0A0F",
  bubbleAssistantText: "#F0F0FF",

  // Overlay / modal
  overlay: "rgba(0, 0, 20, 0.75)",
  modalBackground: "#1E1E2E",

  // Cartoon item card
  cartoonCardBg: "#1E1E2E",
  cartoonCardBorder: "#FF00FF",
  cartoonCardShadow: "rgba(255, 0, 255, 0.35)",

  // Input
  inputBackground: "#12121A",
  inputBorder: "#3A1A3A",
  inputPlaceholder: "#7070A0",

  // Buttons
  buttonPrimary: "#FF00FF",
  buttonPrimaryText: "#0A0A0F",
  buttonSecondary: "#1E1E2E",
  buttonSecondaryText: "#FF00FF",
  buttonDisabled: "#2A1A2A",
  buttonDisabledText: "#5A3A5A",
};

const y2kShadows: ShadowSystem = {
  none: {},
  sm: {
    shadowColor: "#FF00FF",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: "#FF00FF",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: "#FF00FF",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.6,
    shadowRadius: 16,
    elevation: 8,
  },
  xl: {
    shadowColor: "#00FFFF",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.6,
    shadowRadius: 24,
    elevation: 12,
  },
  cartoon: {
    shadowColor: "#FF00FF",
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 0.6,
    shadowRadius: 0,
    elevation: 4,
  },
};

export const y2kTheme: Theme = {
  name: "y2k",
  colors: y2kColors,
  typography: {
    ...typographyBase,
    displayFont: "SpaceGrotesk_700Bold",
    bodyFont: "Inter_400Regular",
    monoFont: "SpaceMono_400Regular",
  },
  spacing,
  borderRadius: {
    ...borderRadiusBase,
    cartoon: 6,       // more angular for Y2K
    cartoonCard: 8,
  },
  shadows: y2kShadows,
  animation: {
    ...animationBase,
    spring: {
      damping: 12,
      stiffness: 300,
      mass: 0.8,
    },
  },
  decorative: {
    primaryAccentSvg: "butterfly",
    dividerStyle: "holographic",
    sparkleEmoji: "✨",
    tagline: "your digital stylist // loading... ✨",
  },
};

// ─── Theme map ────────────────────────────────────────────────

export const themes: Record<ThemeName, Theme> = {
  coquette: coquetteTheme,
  y2k: y2kTheme,
};

export const defaultTheme: ThemeName = "coquette";
