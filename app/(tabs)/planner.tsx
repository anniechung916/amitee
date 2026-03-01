/**
 * Planner Tab
 * - Day strip (7-day selector)
 * - Weather widget (fetched via backend proxy)
 * - Occasion picker
 * - Generate Outfit button → SSE streaming with live stage updates
 * - OutfitCard with flat-lay generation
 */
import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  View,
  ScrollView,
  Pressable,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Location from "expo-location";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ui/ThemedText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DayStrip } from "@/components/planner/DayStrip";
import { WeatherWidget } from "@/components/planner/WeatherWidget";
import { OutfitCard } from "@/components/planner/OutfitCard";
import { usePlannerStore } from "@/store/plannerStore";
import { useClosetStore } from "@/store/closetStore";

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3001";

const OCCASIONS = [
  { key: "everyday",    label: "Everyday",   emoji: "☀️" },
  { key: "work",        label: "Work",        emoji: "💼" },
  { key: "date",        label: "Date Night",  emoji: "💕" },
  { key: "casual",      label: "Casual",      emoji: "👟" },
  { key: "formal",      label: "Formal",      emoji: "👑" },
  { key: "gym",         label: "Gym",         emoji: "💪" },
  { key: "brunch",      label: "Brunch",      emoji: "🥂" },
  { key: "travel",      label: "Travel",      emoji: "✈️" },
] as const;

type Occasion = (typeof OCCASIONS)[number]["key"];

function formatDate(d: Date): string {
  return d.toISOString().split("T")[0];
}

function todayStr(): string {
  return formatDate(new Date());
}

export default function PlannerScreen() {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;

  // ── Store ────────────────────────────────────────────────────
  const {
    plans,
    weather,
    isGenerating,
    generatingStage,
    isLoaded,
    loadFromStorage,
    savePlan,
    markWorn,
    setWeather,
    setGenerating,
    getPlan,
  } = usePlannerStore();

  const wardrobeSnapshot = useClosetStore((s) => s.wardrobeSnapshot);

  // ── Local state ──────────────────────────────────────────────
  const [selectedDate, setSelectedDate] = useState(todayStr());
  const [occasion, setOccasion] = useState<Occasion>("everyday");
  const [isGeneratingFlatLay, setIsGeneratingFlatLay] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [locationPermission, setLocationPermission] = useState<boolean | null>(null);

  const currentPlan = getPlan(selectedDate);
  const isToday = selectedDate === todayStr();

  // ── Init ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!isLoaded) loadFromStorage();
    fetchWeather();
  }, []);

  // ── Weather ──────────────────────────────────────────────────
  const fetchWeather = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setLocationPermission(status === "granted");

      let lat = 40.7128;
      let lon = -74.0060; // NYC fallback

      if (status === "granted") {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        lat = loc.coords.latitude;
        lon = loc.coords.longitude;
      }

      const res = await fetch(`${API_URL}/api/weather?lat=${lat}&lon=${lon}`);
      if (res.ok) {
        const data = await res.json();
        setWeather(data);
      }
    } catch {
      // weather is non-critical
    }
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchWeather();
    setRefreshing(false);
  }, [fetchWeather]);

  // ── Outfit generation ─────────────────────────────────────────
  const generateOutfit = useCallback(async () => {
    if (isGenerating) return;
    setGenerating(true, "Colette is thinking...");

    try {
      const res = await fetch(`${API_URL}/api/planner/generate-outfit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          occasion,
          weather,
          date: selectedDate,
        }),
      });

      if (!res.ok || !res.body) throw new Error("Generation failed");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let generatedOutfit: any = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (line.startsWith("event: progress")) continue;
          if (line.startsWith("data:")) {
            try {
              const json = JSON.parse(line.slice(5).trim());
              if (json.stage && json.message) {
                setGenerating(true, json.message);
              }
              if (json.outfitName) {
                // This is the outfit JSON
                generatedOutfit = json;
              }
            } catch {
              // malformed SSE line
            }
          }
        }
      }

      if (generatedOutfit) {
        const plan = {
          date: selectedDate,
          occasion,
          outfitItems: generatedOutfit.items ?? [],
          outfitName: generatedOutfit.outfitName ?? "Today's Look",
          outfitDescription: generatedOutfit.outfitDescription ?? "",
          stylingTips: generatedOutfit.stylingTips ?? [],
          colorStory: generatedOutfit.colorStory ?? "",
          weatherNote: generatedOutfit.weatherNote ?? "",
          flatLayUrl: undefined,
          weather: weather ?? undefined,
          worn: false,
          generatedAt: new Date().toISOString(),
        };
        await savePlan(plan);
      }
    } catch (err) {
      console.warn("Generate outfit error:", err);
    } finally {
      setGenerating(false);
    }
  }, [isGenerating, occasion, weather, selectedDate, savePlan]);

  // ── Flat-lay ──────────────────────────────────────────────────
  const generateFlatLay = useCallback(async () => {
    if (!currentPlan || isGeneratingFlatLay) return;
    setIsGeneratingFlatLay(true);

    try {
      const res = await fetch(`${API_URL}/api/planner/flat-lay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          outfitItems: currentPlan.outfitItems,
          outfitName: currentPlan.outfitName,
          colorStory: currentPlan.colorStory,
        }),
      });

      if (res.ok) {
        const { flatLayUrl } = await res.json();
        if (flatLayUrl) {
          await savePlan({ ...currentPlan, flatLayUrl });
        }
      }
    } catch {
      // non-fatal
    } finally {
      setIsGeneratingFlatLay(false);
    }
  }, [currentPlan, isGeneratingFlatLay, savePlan]);

  // ── Wear today ────────────────────────────────────────────────
  const handleWearToday = useCallback(async () => {
    if (!currentPlan) return;
    await markWorn(selectedDate);
    // Sync to backend (non-critical)
    fetch(`${API_URL}/api/planner/plan/${selectedDate}/worn`, {
      method: "PATCH",
    }).catch(() => {});
  }, [currentPlan, selectedDate, markWorn]);

  // ── Formatted date header ─────────────────────────────────────
  const dateLabel = isToday
    ? "Today"
    : new Date(selectedDate + "T12:00:00").toLocaleDateString("en-US", {
        weekday: "long", month: "long", day: "numeric",
      });

  // ── Render ────────────────────────────────────────────────────

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{
          gap: spacing[4],
          paddingBottom: spacing[12],
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accent}
          />
        }
      >
        {/* ── Header ── */}
        <View
          style={{
            paddingHorizontal: spacing[5],
            paddingTop: spacing[4],
            paddingBottom: spacing[1],
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View>
            <ThemedText variant="display" style={{ fontSize: 26 }}>
              Outfit Planner {theme.decorative.sparkleEmoji}
            </ThemedText>
            <ThemedText variant="caption" muted>
              {dateLabel}
            </ThemedText>
          </View>
          {weather && (
            <WeatherWidget weather={weather} compact />
          )}
        </View>

        {/* ── Day strip ── */}
        <DayStrip
          selectedDate={selectedDate}
          plans={plans}
          onSelectDate={setSelectedDate}
        />

        {/* ── Weather full widget (today only) ── */}
        {isToday && weather && (
          <Animated.View
            entering={FadeIn.duration(400)}
            style={{ paddingHorizontal: spacing[5] }}
          >
            <WeatherWidget weather={weather} />
          </Animated.View>
        )}

        {/* ── Occasion picker ── */}
        <View style={{ gap: spacing[2] }}>
          <ThemedText
            variant="label"
            style={{ paddingHorizontal: spacing[5] }}
          >
            Occasion
          </ThemedText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: spacing[5],
              gap: spacing[2],
            }}
          >
            {OCCASIONS.map((occ) => (
              <Pressable
                key={occ.key}
                onPress={() => setOccasion(occ.key)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing[2],
                  paddingHorizontal: spacing[3],
                  paddingVertical: spacing[2],
                  borderRadius: borderRadius.full,
                  backgroundColor:
                    occasion === occ.key ? colors.accent : colors.surface,
                  borderWidth: 1.5,
                  borderColor:
                    occasion === occ.key ? colors.accent : colors.border,
                }}
              >
                <ThemedText style={{ fontSize: 14 }}>{occ.emoji}</ThemedText>
                <ThemedText
                  style={{
                    fontSize: 13,
                    fontWeight: occasion === occ.key ? "600" : "400",
                    color:
                      occasion === occ.key
                        ? colors.buttonPrimaryText
                        : colors.textSecondary,
                  }}
                >
                  {occ.label}
                </ThemedText>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* ── Generating indicator ── */}
        {isGenerating && (
          <Animated.View
            entering={FadeIn.duration(200)}
            exiting={FadeOut.duration(200)}
            style={{ paddingHorizontal: spacing[5] }}
          >
            <Card variant="flat" padding="md">
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing[3] }}>
                <ActivityIndicator color={colors.accent} />
                <ThemedText style={{ color: colors.textSecondary, fontSize: 14 }}>
                  {generatingStage || "Generating your look..."}
                </ThemedText>
              </View>
            </Card>
          </Animated.View>
        )}

        {/* ── Outfit card or empty state ── */}
        <View style={{ paddingHorizontal: spacing[5] }}>
          {currentPlan && !isGenerating ? (
            <OutfitCard
              plan={currentPlan}
              isToday={isToday}
              onWearToday={handleWearToday}
              onRegenerateOutfit={generateOutfit}
              onGenerateFlatLay={generateFlatLay}
              isGeneratingFlatLay={isGeneratingFlatLay}
            />
          ) : !isGenerating ? (
            <EmptyPlanState
              date={selectedDate}
              isToday={isToday}
              onGenerate={generateOutfit}
            />
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Empty state ───────────────────────────────────────────────

function EmptyPlanState({
  date,
  isToday,
  onGenerate,
}: {
  date: string;
  isToday: boolean;
  onGenerate: () => void;
}) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;

  return (
    <Card variant="cartoon" padding="lg">
      <View style={{ gap: spacing[5], alignItems: "center" }}>
        <ThemedText style={{ fontSize: 64 }}>
          {isToday ? "🌸" : "📅"}
        </ThemedText>
        <View style={{ gap: spacing[2], alignItems: "center" }}>
          <ThemedText variant="h2" center>
            {isToday ? "What are you wearing today?" : "No outfit planned"}
          </ThemedText>
          <ThemedText variant="body" muted center style={{ maxWidth: 270 }}>
            {isToday
              ? "Let Colette analyze your wardrobe and the weather to suggest the perfect look!"
              : "Plan ahead — Colette will suggest an outfit for this day."}
          </ThemedText>
        </View>
        <Button
          label={`Plan ${isToday ? "Today's" : "This Day's"} Look ${theme.decorative.sparkleEmoji}`}
          onPress={onGenerate}
          size="lg"
          fullWidth
        />
      </View>
    </Card>
  );
}
