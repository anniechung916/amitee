/**
 * Zustand store for wardrobe items.
 * Local-first: persists to AsyncStorage, syncs with backend.
 */
import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ClothingCategory } from "@/constants/config";

// ─── Types ────────────────────────────────────────────────────

export interface WardrobeItem {
  id: string;
  originalPhotoUrl: string;
  cartoonPhotoUrl?: string;
  tryOnRenderUrl?: string;

  // Claude auto-tags
  category: ClothingCategory;
  colors: string[];
  pattern: string;
  fabric: string;
  season: string[];
  formality: "casual" | "smart-casual" | "formal";
  styleTags: string[];
  brand?: string;
  description: string;
  name: string;

  // User-set
  purchasePrice?: number; // USD cents
  storeOfOrigin?: string;
  notes?: string;

  // System
  timesWorn: number;
  lastWorn?: string; // ISO date
  outfitHistory: string[]; // outfit IDs
  createdAt: string;
  updatedAt: string;

  // Upload state (transient, not persisted)
  _uploading?: boolean;
  _error?: string;
}

export type FilterState = {
  category: ClothingCategory | "all";
  season: string | "all";
  formality: string | "all";
  searchQuery: string;
};

interface ClosetState {
  items: WardrobeItem[];
  isLoaded: boolean;
  isSyncing: boolean;
  filter: FilterState;
  wardrobeSnapshot: string; // Claude-generated summary

  // Actions
  loadFromStorage: () => Promise<void>;
  addItem: (item: WardrobeItem) => Promise<void>;
  updateItem: (id: string, patch: Partial<WardrobeItem>) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  logWorn: (id: string) => Promise<void>;
  setFilter: (filter: Partial<FilterState>) => void;
  getFilteredItems: () => WardrobeItem[];
  setWardrobeSnapshot: (snapshot: string) => void;
}

const STORAGE_KEY = "@amifee/wardrobe_items";
const SNAPSHOT_KEY = "@amifee/wardrobe_snapshot";

const DEFAULT_FILTER: FilterState = {
  category: "all",
  season: "all",
  formality: "all",
  searchQuery: "",
};

export const useClosetStore = create<ClosetState>((set, get) => ({
  items: [],
  isLoaded: false,
  isSyncing: false,
  filter: DEFAULT_FILTER,
  wardrobeSnapshot: "",

  loadFromStorage: async () => {
    try {
      const [itemsJson, snapshot] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEY),
        AsyncStorage.getItem(SNAPSHOT_KEY),
      ]);
      set({
        items: itemsJson ? JSON.parse(itemsJson) : [],
        wardrobeSnapshot: snapshot ?? "",
        isLoaded: true,
      });
    } catch {
      set({ items: [], isLoaded: true });
    }
  },

  addItem: async (item) => {
    const items = [item, ...get().items];
    set({ items });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  },

  updateItem: async (id, patch) => {
    const items = get().items.map((item) =>
      item.id === id
        ? { ...item, ...patch, updatedAt: new Date().toISOString() }
        : item
    );
    set({ items });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  },

  removeItem: async (id) => {
    const items = get().items.filter((item) => item.id !== id);
    set({ items });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  },

  logWorn: async (id) => {
    const today = new Date().toISOString().split("T")[0];
    const items = get().items.map((item) =>
      item.id === id
        ? {
            ...item,
            timesWorn: item.timesWorn + 1,
            lastWorn: today,
            updatedAt: new Date().toISOString(),
          }
        : item
    );
    set({ items });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  },

  setFilter: (filter) =>
    set((state) => ({ filter: { ...state.filter, ...filter } })),

  getFilteredItems: () => {
    const { items, filter } = get();
    return items.filter((item) => {
      if (filter.category !== "all" && item.category !== filter.category)
        return false;
      if (
        filter.season !== "all" &&
        !item.season.includes(filter.season)
      )
        return false;
      if (filter.formality !== "all" && item.formality !== filter.formality)
        return false;
      if (filter.searchQuery) {
        const q = filter.searchQuery.toLowerCase();
        const searchable = [
          item.name,
          item.description,
          ...item.styleTags,
          item.brand ?? "",
          item.category,
        ]
          .join(" ")
          .toLowerCase();
        if (!searchable.includes(q)) return false;
      }
      return true;
    });
  },

  setWardrobeSnapshot: (snapshot) => {
    set({ wardrobeSnapshot: snapshot });
    AsyncStorage.setItem(SNAPSHOT_KEY, snapshot).catch(() => {});
  },
}));
