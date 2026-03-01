/**
 * Zustand store for the daily outfit planner.
 * Local-first: persists to AsyncStorage.
 */
import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";

// ─── Types ─────────────────────────────────────────────────────

export interface WeatherData {
  temp: number;
  feelsLike: number;
  tempMin: number;
  tempMax: number;
  humidity: number;
  condition: string;
  description: string;
  emoji: string;
  icon: string;
  windSpeed: number;
  cityName: string;
  _stub?: boolean;
}

export interface OutfitItem {
  name: string;
  category: string;
  description: string;
  matchReason: string;
  wardrobeItemId?: string; // matched actual item ID
}

export interface DailyPlan {
  date: string; // YYYY-MM-DD
  occasion: string;
  outfitItems: OutfitItem[];
  outfitName: string;
  outfitDescription: string;
  stylingTips: string[];
  colorStory: string;
  weatherNote: string;
  flatLayUrl?: string;
  weather?: WeatherData;
  worn: boolean;
  generatedAt: string;
}

interface PlannerState {
  plans: Record<string, DailyPlan>; // keyed by date YYYY-MM-DD
  weather: WeatherData | null;
  isGenerating: boolean;
  generatingStage: string;
  isLoaded: boolean;

  // Actions
  loadFromStorage: () => Promise<void>;
  savePlan: (plan: DailyPlan) => Promise<void>;
  markWorn: (date: string) => Promise<void>;
  removePlan: (date: string) => Promise<void>;
  setWeather: (weather: WeatherData) => void;
  setGenerating: (generating: boolean, stage?: string) => void;
  getPlan: (date: string) => DailyPlan | undefined;
}

const PLANS_KEY = "@amifee/planner_plans";

export const usePlannerStore = create<PlannerState>((set, get) => ({
  plans: {},
  weather: null,
  isGenerating: false,
  generatingStage: "",
  isLoaded: false,

  loadFromStorage: async () => {
    try {
      const json = await AsyncStorage.getItem(PLANS_KEY);
      set({ plans: json ? JSON.parse(json) : {}, isLoaded: true });
    } catch {
      set({ plans: {}, isLoaded: true });
    }
  },

  savePlan: async (plan) => {
    const plans = { ...get().plans, [plan.date]: plan };
    set({ plans });
    await AsyncStorage.setItem(PLANS_KEY, JSON.stringify(plans));
  },

  markWorn: async (date) => {
    const plan = get().plans[date];
    if (!plan) return;
    const plans = { ...get().plans, [date]: { ...plan, worn: true } };
    set({ plans });
    await AsyncStorage.setItem(PLANS_KEY, JSON.stringify(plans));
  },

  removePlan: async (date) => {
    const { [date]: _, ...rest } = get().plans;
    set({ plans: rest });
    await AsyncStorage.setItem(PLANS_KEY, JSON.stringify(rest));
  },

  setWeather: (weather) => set({ weather }),

  setGenerating: (isGenerating, stage = "") =>
    set({ isGenerating, generatingStage: stage }),

  getPlan: (date) => get().plans[date],
}));
