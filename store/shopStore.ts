/**
 * Zustand store for shopping — recommendations, gap analysis, purchase queue.
 * Queue + autonomy mode persisted to AsyncStorage.
 */
import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AutonomyMode, AUTONOMY_MODES } from "@/constants/config";

// ─── Types ────────────────────────────────────────────────────

export interface ShopItem {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number;       // USD cents
  priceFormatted: string; // "$49.99"
  url: string;
  reason: string;      // Why Colette picked this
  matchScore: number;  // 0–100
  trendAlignment: string[]; // aesthetic labels
  retailer: string;
  inStock: boolean;
}

export interface WardrobeGap {
  id: string;
  category: string;
  description: string;
  priority: "high" | "medium" | "low";
  reason: string;
  suggestedItems: string[];
  estimatedBudget?: number; // USD cents
}

export interface QueueEntry {
  id: string;
  item: ShopItem;
  status: "pending" | "purchased" | "failed" | "restock-watch";
  autonomyMode: AutonomyMode;
  addedAt: string;
  purchasedAt?: string;
}

interface ShopState {
  recommendations: ShopItem[];
  gaps: WardrobeGap[];
  queue: QueueEntry[];
  autonomyMode: AutonomyMode;
  isLoadingRecs: boolean;
  isLoadingGaps: boolean;
  recsLastFetched: string | null;
  gapsLastFetched: string | null;
  isLoaded: boolean;

  loadFromStorage: () => Promise<void>;
  setRecommendations: (items: ShopItem[]) => void;
  setGaps: (gaps: WardrobeGap[]) => void;
  setLoadingRecs: (v: boolean) => void;
  setLoadingGaps: (v: boolean) => void;
  addToQueue: (item: ShopItem) => Promise<void>;
  removeFromQueue: (id: string) => Promise<void>;
  updateQueueEntry: (id: string, patch: Partial<QueueEntry>) => Promise<void>;
  setAutonomyMode: (mode: AutonomyMode) => Promise<void>;
  isInQueue: (itemId: string) => boolean;
}

const QUEUE_KEY = "@amifee/shop_queue";
const AUTONOMY_KEY = "@amifee/shop_autonomy_mode";

export const useShopStore = create<ShopState>((set, get) => ({
  recommendations: [],
  gaps: [],
  queue: [],
  autonomyMode: AUTONOMY_MODES.ALWAYS_CONFIRM,
  isLoadingRecs: false,
  isLoadingGaps: false,
  recsLastFetched: null,
  gapsLastFetched: null,
  isLoaded: false,

  loadFromStorage: async () => {
    try {
      const [queueJson, autonomy] = await Promise.all([
        AsyncStorage.getItem(QUEUE_KEY),
        AsyncStorage.getItem(AUTONOMY_KEY),
      ]);
      set({
        queue: queueJson ? JSON.parse(queueJson) : [],
        autonomyMode: (autonomy as AutonomyMode) ?? AUTONOMY_MODES.ALWAYS_CONFIRM,
        isLoaded: true,
      });
    } catch {
      set({ isLoaded: true });
    }
  },

  setRecommendations: (items) =>
    set({ recommendations: items, recsLastFetched: new Date().toISOString() }),

  setGaps: (gaps) =>
    set({ gaps, gapsLastFetched: new Date().toISOString() }),

  setLoadingRecs: (v) => set({ isLoadingRecs: v }),
  setLoadingGaps: (v) => set({ isLoadingGaps: v }),

  addToQueue: async (item) => {
    const entry: QueueEntry = {
      id: `q-${Date.now()}`,
      item,
      status: "pending",
      autonomyMode: get().autonomyMode,
      addedAt: new Date().toISOString(),
    };
    const queue = [entry, ...get().queue];
    set({ queue });
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  },

  removeFromQueue: async (id) => {
    const queue = get().queue.filter((e) => e.id !== id);
    set({ queue });
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  },

  updateQueueEntry: async (id, patch) => {
    const queue = get().queue.map((e) =>
      e.id === id ? { ...e, ...patch } : e
    );
    set({ queue });
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  },

  setAutonomyMode: async (mode) => {
    set({ autonomyMode: mode });
    await AsyncStorage.setItem(AUTONOMY_KEY, mode);
  },

  isInQueue: (itemId) => get().queue.some((e) => e.item.id === itemId),
}));
