// ─────────────────────────────────────────────────────────────
//  Amifée — App Configuration Constants
// ─────────────────────────────────────────────────────────────

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3001";

export const WS_URL =
  process.env.EXPO_PUBLIC_WS_URL ?? "ws://localhost:3001";

// Onboarding steps in order
export const ONBOARDING_STEPS = [
  "body-scan",
  "vibe-detection",
  "social-connect",
  "theme-settings",
] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

// Store retailer configs
export const RETAILERS = [
  { id: "asos", name: "ASOS", icon: "🛍️", enabled: true },
  { id: "zara", name: "Zara", icon: "🖤", enabled: true },
  { id: "amazon", name: "Amazon Fashion", icon: "📦", enabled: false },
  { id: "farfetch", name: "Farfetch", icon: "💎", enabled: false },
  { id: "shein", name: "Shein", icon: "🌸", enabled: true },
  { id: "netaporter", name: "Net-a-Porter", icon: "🌹", enabled: false },
  { id: "depop", name: "Depop", icon: "♻️", enabled: true },
  { id: "vestiaire", name: "Vestiaire Collective", icon: "👑", enabled: false },
] as const;

export type RetailerId = (typeof RETAILERS)[number]["id"];

// Purchase autonomy modes
export const AUTONOMY_MODES = {
  FULL_AUTO: "full_auto",
  AUTO_NOTIFY: "auto_notify",
  ALWAYS_CONFIRM: "always_confirm",
  AUTO_IF_LIMITED: "auto_if_limited",
} as const;

export type AutonomyMode = (typeof AUTONOMY_MODES)[keyof typeof AUTONOMY_MODES];

export const AUTONOMY_LABELS: Record<AutonomyMode, string> = {
  full_auto: "Full auto-buy",
  auto_notify: "Auto-buy, notify after",
  always_confirm: "Always confirm first",
  auto_if_limited: "Auto if out-of-stock/limited",
};

// Clothing categories
export const CLOTHING_CATEGORIES = [
  "tops",
  "bottoms",
  "dresses",
  "outerwear",
  "shoes",
  "accessories",
  "bags",
  "activewear",
  "swimwear",
  "sleepwear",
  "underwear",
  "jewelry",
] as const;
export type ClothingCategory = (typeof CLOTHING_CATEGORIES)[number];

// Social platforms
export const SOCIAL_PLATFORMS = [
  { id: "instagram", name: "Instagram", icon: "📸" },
  { id: "tiktok", name: "TikTok", icon: "🎵" },
  { id: "pinterest", name: "Pinterest", icon: "📌" },
  { id: "twitter", name: "Twitter / X", icon: "🐦" },
] as const;

export type SocialPlatformId = (typeof SOCIAL_PLATFORMS)[number]["id"];

// Weather thresholds for outfit suggestions (°F)
export const WEATHER_THRESHOLDS = {
  VERY_COLD: 32,
  COLD: 50,
  COOL: 60,
  MILD: 70,
  WARM: 80,
  HOT: 90,
} as const;

// Colette AI persona
export const COLETTE_SYSTEM_PROMPT_BASE = `You are Colette 🎀, the user's AI best friend and personal stylist inside Amifée.

Personality:
- Bubbly, warm, fashion-forward, and encouraging
- Use light emoji naturally (not excessively) — 🎀✨💕🌸💌
- Reference specific items from the user's closet by name when relevant
- Make the user feel confident and excited about their style
- Give honest but kind feedback
- Stay grounded in what the user actually owns + their vibe

You have access to:
- The user's wardrobe snapshot (their closet summary)
- Their outfit history
- Their vibe profile (aesthetic, color palette, style preferences)
- Their Trend DNA (social trends they follow)
- Current weather conditions
- This week's trending items

Always respond in a conversational, friendly tone. When suggesting outfits, be specific with item references. When suggesting purchases, explain why it fits their vibe.`;

// App storage keys
export const STORAGE_KEYS = {
  ONBOARDING_COMPLETE: "@amifee/onboarding_complete",
  USER_PROFILE: "@amifee/user_profile",
  THEME: "@amifee/theme",
  AUTH_TOKEN: "@amifee/auth_token",
  BODY_MEASUREMENTS: "@amifee/body_measurements",
  VIBE_PROFILE: "@amifee/vibe_profile",
  SHOPPING_SETTINGS: "@amifee/shopping_settings",
  CONNECTED_SOCIALS: "@amifee/connected_socials",
} as const;
