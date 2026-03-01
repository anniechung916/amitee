/**
 * Home Tab — Live weather, today's outfit, Trend DNA teaser, Colette CTA
 */
import React, { useEffect } from "react";
import {
  View,
  ScrollView,
  Pressable,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Link, useRouter } from "expo-router";
import { useTheme } from "@/hooks/useTheme";
import { useUser } from "@/context/UserContext";
import { ThemedText } from "@/components/ui/ThemedText";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ThemeDivider } from "@/components/decorative/BowDivider";
import { usePlannerStore } from "@/store/plannerStore";
import { useTrendStore } from "@/store/trendStore";

// ─── Today date helper ──────────────────────────────────────
function todayKey(): string {
  return new Date().toISOString().split("T")[0];
}

// ─── Weather emoji fallback ─────────────────────────────────
function weatherEmoji(condition: string): string {
  const c = condition?.toLowerCase() ?? "";
  if (c.includes("clear") || c.includes("sunny")) return "☀️";
  if (c.includes("partly")) return "⛅";
  if (c.includes("cloud") || c.includes("overcast")) return "☁️";
  if (c.includes("rain") || c.includes("drizzle")) return "🌧️";
  if (c.includes("snow")) return "❄️";
  if (c.includes("thunder")) return "⛈️";
  if (c.includes("fog") || c.includes("mist")) return "🌫️";
  return "🌸";
}

// ─── Components ─────────────────────────────────────────────

function WeatherCard() {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;
  const weather = usePlannerStore((s) => s.weather);

  if (!weather) {
    return (
      <Card variant="cartoon" padding="md">
        <View style={{ gap: spacing[3] }}>
          <ThemedText variant="label">Today's Weather</ThemedText>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <View style={{ gap: spacing[1] }}>
              <ThemedText variant="h2">Checking weather…</ThemedText>
              <ThemedText variant="body" muted>
                Open the Planner to fetch your local forecast
              </ThemedText>
            </View>
            <ThemedText style={{ fontSize: 48 }}>🌸</ThemedText>
          </View>
        </View>
      </Card>
    );
  }

  const emoji = weather.emoji ?? weatherEmoji(weather.condition);
  const tempC = Math.round((weather.temp - 32) * 5 / 9);

  return (
    <Card variant="cartoon" padding="md">
      <View style={{ gap: spacing[3] }}>
        <ThemedText variant="label">{weather.cityName} — Today</ThemedText>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ gap: spacing[1] }}>
            <ThemedText variant="h2">
              {emoji} {weather.description}
            </ThemedText>
            <ThemedText variant="body" muted>
              {Math.round(weather.temp)}°F ({tempC}°C) • {weather.humidity}% humidity
            </ThemedText>
            <ThemedText variant="caption">
              Feels like {Math.round(weather.feelsLike)}°F • Wind {Math.round(weather.windSpeed)} mph
            </ThemedText>
          </View>
        </View>
      </View>
    </Card>
  );
}

function TodayOutfitCard() {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;
  const plan = usePlannerStore((s) => s.getPlan(todayKey()));

  if (!plan) {
    return (
      <Card variant="cartoon" padding="lg">
        <View style={{ gap: spacing[4], alignItems: "center" }}>
          <View
            style={{
              width: "100%",
              height: 200,
              backgroundColor: colors.backgroundSecondary,
              borderRadius: borderRadius.xl,
              alignItems: "center",
              justifyContent: "center",
              gap: spacing[2],
            }}
          >
            <ThemedText style={{ fontSize: 48 }}>👗</ThemedText>
            <ThemedText variant="body" muted center>
              No outfit planned yet{"\n"}Open the Planner to generate one
            </ThemedText>
          </View>
          <View style={{ flexDirection: "row", gap: spacing[3], width: "100%" }}>
            <Link href="/(tabs)/closet" asChild style={{ flex: 1 }}>
              <Button label="Add to Closet" fullWidth size="md" />
            </Link>
            <Link href="/(tabs)/planner" asChild style={{ flex: 1 }}>
              <Button label="Plan Outfit" variant="secondary" fullWidth size="md" />
            </Link>
          </View>
        </View>
      </Card>
    );
  }

  return (
    <Card variant="elevated" padding="lg">
      <View style={{ gap: spacing[4] }}>
        {/* Flatlay or placeholder */}
        {plan.flatLayUrl ? (
          <Image
            source={{ uri: plan.flatLayUrl }}
            style={{
              width: "100%",
              height: 220,
              borderRadius: borderRadius.xl,
            }}
            resizeMode="cover"
          />
        ) : (
          <View
            style={{
              width: "100%",
              height: 160,
              backgroundColor: colors.backgroundSecondary,
              borderRadius: borderRadius.xl,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ThemedText style={{ fontSize: 40 }}>✨</ThemedText>
          </View>
        )}

        {/* Outfit info */}
        <View style={{ gap: spacing[2] }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <ThemedText variant="h3">{plan.outfitName}</ThemedText>
            {plan.worn && (
              <View
                style={{
                  backgroundColor: colors.accentLight,
                  paddingHorizontal: spacing[3],
                  paddingVertical: spacing[1],
                  borderRadius: borderRadius.full,
                }}
              >
                <ThemedText variant="caption" style={{ color: colors.accent }}>
                  Worn today ✓
                </ThemedText>
              </View>
            )}
          </View>
          <ThemedText variant="body" muted>
            {plan.outfitDescription}
          </ThemedText>
          <ThemedText variant="caption">{plan.colorStory}</ThemedText>
        </View>

        {/* Items list */}
        {plan.outfitItems.length > 0 && (
          <View style={{ gap: spacing[2] }}>
            {plan.outfitItems.slice(0, 4).map((item, i) => (
              <View
                key={i}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing[3],
                }}
              >
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: colors.accent,
                  }}
                />
                <ThemedText variant="bodySmall">
                  {item.name}
                </ThemedText>
              </View>
            ))}
          </View>
        )}

        <Link href="/(tabs)/planner" asChild>
          <Button
            label={plan.worn ? "View Planner" : "Mark as Worn 💕"}
            variant="secondary"
            size="sm"
            fullWidth
          />
        </Link>
      </View>
    </Card>
  );
}

function TrendDNATeaser() {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;
  const router = useRouter();
  const trendDNA = useTrendStore((s) => s.trendDNA);
  const isGenerating = useTrendStore((s) => s.isGenerating);
  const generatingProgress = useTrendStore((s) => s.generatingProgress);

  if (isGenerating) {
    return (
      <Card variant="cartoon" padding="md">
        <View style={{ gap: spacing[3] }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing[2] }}>
            <ThemedText style={{ fontSize: 20 }}>✨</ThemedText>
            <ThemedText variant="label">Analysing Your Style Pulse…</ThemedText>
          </View>
          <ThemedText variant="body" muted>
            {generatingProgress || "Generating your Trend DNA…"}
          </ThemedText>
        </View>
      </Card>
    );
  }

  if (!trendDNA) {
    return (
      <Pressable onPress={() => router.push("/trend-dna")}>
        <Card variant="cartoon" padding="md">
          <View style={{ gap: spacing[3] }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing[2] }}>
              <ThemedText style={{ fontSize: 20 }}>📱</ThemedText>
              <ThemedText variant="label">Connect Your Socials</ThemedText>
            </View>
            <ThemedText variant="body" muted>
              Link Instagram, TikTok or Pinterest to unlock your personalised Trend DNA — weekly style insights powered by Claude.
            </ThemedText>
            <Button
              label="Get My Trend DNA ✨"
              size="sm"
              fullWidth
              onPress={() => router.push("/trend-dna")}
            />
          </View>
        </Card>
      </Pressable>
    );
  }

  return (
    <Pressable onPress={() => router.push("/trend-dna")}>
      <Card variant="elevated" padding="md">
        <View style={{ gap: spacing[3] }}>
          {/* Header */}
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing[2] }}>
              <ThemedText style={{ fontSize: 18 }}>✨</ThemedText>
              <ThemedText variant="label">Your Trend DNA</ThemedText>
            </View>
            <ThemedText variant="caption" muted>
              Tap to explore →
            </ThemedText>
          </View>

          {/* Aesthetic pills */}
          {trendDNA.aesthetic?.length > 0 && (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing[2] }}>
              {trendDNA.aesthetic.slice(0, 3).map((a, i) => (
                <View
                  key={i}
                  style={{
                    backgroundColor: colors.accentLight,
                    paddingHorizontal: spacing[3],
                    paddingVertical: spacing[1],
                    borderRadius: borderRadius.full,
                  }}
                >
                  <ThemedText variant="caption" style={{ color: colors.accent }}>
                    {a}
                  </ThemedText>
                </View>
              ))}
            </View>
          )}

          {/* Top weekly highlight */}
          {trendDNA.weeklyHighlights?.[0] && (
            <View
              style={{
                backgroundColor: colors.backgroundSecondary,
                borderRadius: borderRadius.md,
                padding: spacing[3],
              }}
            >
              <ThemedText variant="bodySmall">
                💡 {trendDNA.weeklyHighlights[0]}
              </ThemedText>
            </View>
          )}

          <ThemedText variant="caption" muted>
            {trendDNA.postsAnalyzed > 0
              ? `Based on ${trendDNA.postsAnalyzed} posts from ${trendDNA.connectedPlatforms?.join(", ")}`
              : `Sample data • Connect socials for personalised insights`}
          </ThemedText>
        </View>
      </Card>
    </Pressable>
  );
}

// ─── Main screen ────────────────────────────────────────────

export default function HomeScreen() {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const { profile } = useUser();
  const loadTrend = useTrendStore((s) => s.loadFromStorage);
  const loadPlanner = usePlannerStore((s) => s.loadFromStorage);

  useEffect(() => {
    loadTrend();
    loadPlanner();
  }, []);

  const greeting = getTimeGreeting();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{ padding: spacing[6], gap: spacing[5] }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View style={{ gap: spacing[1] }}>
            <ThemedText variant="display" style={{ fontSize: 26 }}>
              {greeting}
              {profile?.name ? `, ${profile.name.split(" ")[0]}` : ""}
            </ThemedText>
            <ThemedText variant="bodySmall">{theme.decorative.tagline}</ThemedText>
          </View>
          <Link href="/settings" asChild>
            <Pressable
              style={{
                width: 42,
                height: 42,
                borderRadius: theme.borderRadius.full,
                backgroundColor: colors.surface,
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 1.5,
                borderColor: colors.border,
              }}
            >
              <ThemedText style={{ fontSize: 18 }}>⚙️</ThemedText>
            </Pressable>
          </Link>
        </View>

        {/* Live weather */}
        <WeatherCard />

        {/* Colette greeting */}
        <Card variant="elevated" padding="md">
          <View style={{ gap: spacing[3] }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing[3] }}>
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: theme.borderRadius.full,
                  backgroundColor: colors.accentLight,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <ThemedText style={{ fontSize: 24 }}>🎀</ThemedText>
              </View>
              <View>
                <ThemedText variant="h3">Colette</ThemedText>
                <ThemedText variant="caption">Your AI stylist</ThemedText>
              </View>
            </View>
            <ThemedText variant="chat">
              {greeting.includes("Morning")
                ? `Good morning! ✨ I'm here to help you put together the perfect look. What's on the agenda today?`
                : `Hey gorgeous! 💕 Ready to style today's look? I've been keeping an eye on what's trending for you.`}
            </ThemedText>
            <Link href="/(tabs)/chat" asChild>
              <Button label="Chat with Colette 💕" size="sm" variant="secondary" />
            </Link>
          </View>
        </Card>

        <ThemeDivider />

        {/* Today's outfit */}
        <View style={{ gap: spacing[3] }}>
          <ThemedText variant="h2">Today's Look</ThemedText>
          <TodayOutfitCard />
        </View>

        {/* Trend DNA teaser */}
        <View style={{ gap: spacing[3] }}>
          <ThemedText variant="h2">Style Pulse</ThemedText>
          <TrendDNATeaser />
        </View>

        {/* Quick links */}
        <View style={{ gap: spacing[3] }}>
          <ThemedText variant="h2">Discover</ThemedText>
          <View style={{ flexDirection: "row", gap: spacing[3] }}>
            <Link href="/(tabs)/shop" asChild style={{ flex: 1 }}>
              <Pressable>
                <Card variant="cartoon" padding="md">
                  <View style={{ gap: spacing[2], alignItems: "center" }}>
                    <ThemedText style={{ fontSize: 28 }}>🛍️</ThemedText>
                    <ThemedText variant="bodySmall" center>
                      This Week's Picks
                    </ThemedText>
                  </View>
                </Card>
              </Pressable>
            </Link>
            <Link href="/try-on-studio" asChild style={{ flex: 1 }}>
              <Pressable>
                <Card variant="cartoon" padding="md">
                  <View style={{ gap: spacing[2], alignItems: "center" }}>
                    <ThemedText style={{ fontSize: 28 }}>🪞</ThemedText>
                    <ThemedText variant="bodySmall" center>
                      Try-On Studio
                    </ThemedText>
                  </View>
                </Card>
              </Pressable>
            </Link>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning ✨";
  if (hour < 17) return "Good afternoon 🌸";
  return "Good evening 💕";
}
