import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { STORAGE_KEYS, AutonomyMode, RetailerId, SocialPlatformId, ClothingCategory } from "@/constants/config";

// ─── Types ────────────────────────────────────────────────────

export interface BodyMeasurements {
  height?: number;        // cm
  shoulderWidth?: number; // cm
  bust?: number;          // cm
  waist?: number;         // cm
  hips?: number;          // cm
  inseam?: number;        // cm
  armLength?: number;     // cm
  weight?: number;        // kg (optional)
  nanaBananaModelId?: string;
}

export interface VibeProfile {
  aestheticLabel: string;       // e.g. "Dark Coquette", "Soft Y2K"
  colorPalette: string[];       // hex colors
  keywords: string[];           // e.g. ["feminine", "romantic", "pastel"]
  formality: "casual" | "smart-casual" | "formal" | "mixed";
  silhouettes: string[];        // e.g. ["flowy", "fitted", "oversized"]
  themes: string[];             // e.g. ["floral", "lace", "minimalist"]
  moodboardImages: string[];    // URLs/URIs of uploaded inspo images
  generatedAt: string;          // ISO timestamp
}

export interface TrendDNA {
  personalVibe: VibeProfile;
  socialTrends: {
    trendingItems: string[];
    trendingAesthetics: string[];
    trendingColors: string[];
    viralPieces: string[];
    extractedAt: string;
  };
  trendOverlapScore: number; // 0–100
  updatedAt: string;
}

export interface ShoppingSettings {
  enabledStores: RetailerId[];
  autonomyByCategory: Partial<Record<ClothingCategory | "default", AutonomyMode>>;
  monthlyBudgetCap: number;        // USD cents
  perItemMax: number;              // USD cents
  sizingByStore: Partial<Record<RetailerId, string>>;
  stripePaymentMethodId?: string;
  shippingAddress?: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
}

export interface ConnectedSocial {
  platform: SocialPlatformId;
  username?: string;
  accessToken?: string;
  connectedAt: string;
}

export interface UserProfile {
  id?: string;
  measurements?: BodyMeasurements;
  vibeProfile?: VibeProfile;
  trendDNA?: TrendDNA;
  shoppingSettings?: ShoppingSettings;
  connectedSocials: ConnectedSocial[];
  onboardingComplete: boolean;
  onboardingStep: number; // 0–3
}

const defaultProfile: UserProfile = {
  connectedSocials: [],
  onboardingComplete: false,
  onboardingStep: 0,
};

// ─── Context ──────────────────────────────────────────────────

interface UserContextValue {
  profile: UserProfile;
  updateProfile: (partial: Partial<UserProfile>) => Promise<void>;
  updateMeasurements: (m: Partial<BodyMeasurements>) => Promise<void>;
  updateVibeProfile: (v: VibeProfile) => Promise<void>;
  updateShoppingSettings: (s: Partial<ShoppingSettings>) => Promise<void>;
  addConnectedSocial: (social: ConnectedSocial) => Promise<void>;
  completeOnboarding: () => Promise<void>;
  isLoaded: boolean;
}

const UserContext = createContext<UserContextValue>({
  profile: defaultProfile,
  updateProfile: async () => {},
  updateMeasurements: async () => {},
  updateVibeProfile: async () => {},
  updateShoppingSettings: async () => {},
  addConnectedSocial: async () => {},
  completeOnboarding: async () => {},
  isLoaded: false,
});

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<UserProfile>(defaultProfile);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEYS.USER_PROFILE)
      .then((stored) => {
        if (stored) {
          try {
            setProfile(JSON.parse(stored));
          } catch {}
        }
      })
      .finally(() => setIsLoaded(true));
  }, []);

  const persist = useCallback(async (updated: UserProfile) => {
    setProfile(updated);
    await AsyncStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(updated));
  }, []);

  const updateProfile = useCallback(
    async (partial: Partial<UserProfile>) => {
      setProfile((prev) => {
        const updated = { ...prev, ...partial };
        AsyncStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(updated));
        return updated;
      });
    },
    []
  );

  const updateMeasurements = useCallback(
    async (m: Partial<BodyMeasurements>) => {
      setProfile((prev) => {
        const updated = {
          ...prev,
          measurements: { ...prev.measurements, ...m },
        };
        AsyncStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(updated));
        return updated;
      });
    },
    []
  );

  const updateVibeProfile = useCallback(
    async (v: VibeProfile) => {
      await persist({ ...profile, vibeProfile: v });
    },
    [profile, persist]
  );

  const updateShoppingSettings = useCallback(
    async (s: Partial<ShoppingSettings>) => {
      setProfile((prev) => {
        const updated = {
          ...prev,
          shoppingSettings: { ...prev.shoppingSettings, ...s } as ShoppingSettings,
        };
        AsyncStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(updated));
        return updated;
      });
    },
    []
  );

  const addConnectedSocial = useCallback(
    async (social: ConnectedSocial) => {
      setProfile((prev) => {
        const filtered = prev.connectedSocials.filter(
          (s) => s.platform !== social.platform
        );
        const updated = { ...prev, connectedSocials: [...filtered, social] };
        AsyncStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(updated));
        return updated;
      });
    },
    []
  );

  const completeOnboarding = useCallback(async () => {
    await updateProfile({ onboardingComplete: true, onboardingStep: 4 });
    await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING_COMPLETE, "true");
  }, [updateProfile]);

  return (
    <UserContext.Provider
      value={{
        profile,
        updateProfile,
        updateMeasurements,
        updateVibeProfile,
        updateShoppingSettings,
        addConnectedSocial,
        completeOnboarding,
        isLoaded,
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  return useContext(UserContext);
}
