/**
 * Zustand store for Trend DNA — user's social-scraped style pulse.
 * Persists to AsyncStorage; refreshed weekly by backend cron.
 */
import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";

// ─── Types ────────────────────────────────────────────────────

export interface TrendItem {
  name: string;
  category: string;
  description: string;
  viralScore: number; // 0–100
  platforms: string[];
}

export interface TrendDNA {
  aesthetic: string[];          // e.g. ["coquette", "dark academia"]
  trendingColors: string[];     // e.g. ["burgundy", "sage green"]
  trendingItems: string[];      // e.g. ["ballet flats", "knit cardigans"]
  avoidItems: string[];         // overdone / dated items to skip
  currentTrends: TrendItem[];   // detailed breakdown
  styleInsights: string;        // Claude's narrative
  weeklyHighlights: string[];   // 3–5 bite-sized trend notes
  connectedPlatforms: string[]; // which platforms were scraped
  postsAnalyzed: number;
  generatedAt: string;          // ISO date
}

interface TrendState {
  trendDNA: TrendDNA | null;
  isGenerating: boolean;
  generatingProgress: string;
  lastRefreshed: string | null; // ISO date
  isLoaded: boolean;

  loadFromStorage: () => Promise<void>;
  setTrendDNA: (dna: TrendDNA) => Promise<void>;
  setGenerating: (generating: boolean, progress?: string) => void;
  clearTrendDNA: () => Promise<void>;
}

// ─── Constants ────────────────────────────────────────────────

const TREND_KEY = "@amifee/trend_dna";
const REFRESH_KEY = "@amifee/trend_last_refresh";

// ─── Store ────────────────────────────────────────────────────

export const useTrendStore = create<TrendState>((set) => ({
  trendDNA: null,
  isGenerating: false,
  generatingProgress: "",
  lastRefreshed: null,
  isLoaded: false,

  loadFromStorage: async () => {
    try {
      const [dnaJson, refreshed] = await Promise.all([
        AsyncStorage.getItem(TREND_KEY),
        AsyncStorage.getItem(REFRESH_KEY),
      ]);
      set({
        trendDNA: dnaJson ? JSON.parse(dnaJson) : null,
        lastRefreshed: refreshed,
        isLoaded: true,
      });
    } catch {
      set({ isLoaded: true });
    }
  },

  setTrendDNA: async (dna) => {
    const now = new Date().toISOString();
    set({ trendDNA: dna, lastRefreshed: now });
    await Promise.all([
      AsyncStorage.setItem(TREND_KEY, JSON.stringify(dna)),
      AsyncStorage.setItem(REFRESH_KEY, now),
    ]).catch(() => {});
  },

  setGenerating: (isGenerating, generatingProgress = "") => {
    set({ isGenerating, generatingProgress });
  },

  clearTrendDNA: async () => {
    set({ trendDNA: null, lastRefreshed: null });
    await Promise.all([
      AsyncStorage.removeItem(TREND_KEY),
      AsyncStorage.removeItem(REFRESH_KEY),
    ]).catch(() => {});
  },
}));
