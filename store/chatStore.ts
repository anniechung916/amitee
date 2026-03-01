/**
 * Zustand store for Colette chat history.
 * Persists to AsyncStorage, max 200 messages retained.
 */
import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";

// ─── Types ────────────────────────────────────────────────────

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string; // ISO string
  streaming?: boolean;
}

interface ChatState {
  messages: ChatMessage[];
  isLoaded: boolean;

  loadMessages: () => Promise<void>;
  addMessage: (msg: ChatMessage) => Promise<void>;
  updateMessage: (id: string, patch: Partial<ChatMessage>) => void;
  finalizeMessage: (id: string, patch: Partial<ChatMessage>) => Promise<void>;
  clearMessages: () => Promise<void>;
}

// ─── Constants ────────────────────────────────────────────────

const CHAT_KEY = "@amifee/chat_messages";
const MAX_STORED = 200;

const makeWelcome = (): ChatMessage => ({
  id: "colette_welcome",
  role: "assistant",
  content:
    "Hey gorgeous! I'm Colette, your AI stylist bestie 🎀\n\nI know your wardrobe, your vibe, and what's trending right now. Ask me anything — outfit ideas, shopping recs, or what to wear today. What are we working with? 💕",
  timestamp: new Date().toISOString(),
});

// ─── Store ────────────────────────────────────────────────────

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [makeWelcome()],
  isLoaded: false,

  loadMessages: async () => {
    try {
      const json = await AsyncStorage.getItem(CHAT_KEY);
      const stored: ChatMessage[] = json ? JSON.parse(json) : [];
      set({
        messages: stored.length > 0 ? stored : [makeWelcome()],
        isLoaded: true,
      });
    } catch {
      set({ messages: [makeWelcome()], isLoaded: true });
    }
  },

  addMessage: async (msg) => {
    const messages = [...get().messages, msg];
    set({ messages });
    const toStore = messages.slice(-MAX_STORED);
    AsyncStorage.setItem(CHAT_KEY, JSON.stringify(toStore)).catch(() => {});
  },

  updateMessage: (id, patch) => {
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === id ? { ...m, ...patch } : m
      ),
    }));
  },

  finalizeMessage: async (id, patch) => {
    const messages = get().messages.map((m) =>
      m.id === id ? { ...m, ...patch } : m
    );
    set({ messages });
    const toStore = messages.slice(-MAX_STORED);
    AsyncStorage.setItem(CHAT_KEY, JSON.stringify(toStore)).catch(() => {});
  },

  clearMessages: async () => {
    const welcome = makeWelcome();
    set({ messages: [welcome] });
    AsyncStorage.setItem(CHAT_KEY, JSON.stringify([welcome])).catch(() => {});
  },
}));
