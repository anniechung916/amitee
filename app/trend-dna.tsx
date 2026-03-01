/**
 * Trend DNA — Full detail screen
 * Shows aesthetic labels, trending colors, items, weekly highlights,
 * social account connection, and a manual refresh trigger.
 */
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ui/ThemedText";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ThemeDivider } from "@/components/decorative/BowDivider";
import { useTrendStore, TrendDNA } from "@/store/trendStore";
import { API_BASE_URL, SOCIAL_PLATFORMS, STORAGE_KEYS } from "@/constants/config";

// ─── Types ───────────────────────────────────────────────────

interface ConnectedAccount {
  platform: string;
  username: string;
}

// ─── Helpers ─────────────────────────────────────────────────

function viralScoreColor(score: number, accent: string, accentLight: string, muted: string): string {
  if (score >= 85) return accent;
  if (score >= 65) return accentLight;
  return muted;
}

function relativeDate(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 14) return "Last week";
  return `${Math.floor(days / 7)} weeks ago`;
}

// ─── Sub-components ──────────────────────────────────────────

function SectionHeader({ label }: { label: string }) {
  const theme = useTheme();
  return (
    <ThemedText variant="h2" style={{ marginBottom: theme.spacing[2] }}>
      {label}
    </ThemedText>
  );
}

function AestheticPills({ items }: { items: string[] }) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing[2] }}>
      {items.map((a, i) => (
        <View
          key={i}
          style={{
            backgroundColor: colors.accentLight,
            paddingHorizontal: spacing[4],
            paddingVertical: spacing[2],
            borderRadius: borderRadius.full,
            borderWidth: 1,
            borderColor: colors.accent + "40",
          }}
        >
          <ThemedText variant="bodySmall" style={{ color: colors.accent, fontWeight: "600" }}>
            {a}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

function ColorChips({ colors: colorList }: { colors: string[] }) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;

  // Map color names to approximate hex for display
  const colorMap: Record<string, string> = {
    "dusty rose": "#E8B4B8",
    "chocolate brown": "#7B4B2A",
    ecru: "#F0EBD8",
    "deep burgundy": "#6B2D3E",
    sage: "#8FAF8F",
    "sage green": "#8FAF8F",
    "forest green": "#2D5A27",
    camel: "#C4A882",
    ivory: "#FFFFF0",
    black: "#1A1A1A",
    white: "#F8F8F8",
    navy: "#1B2A4A",
    cobalt: "#0047AB",
    lilac: "#C8A2C8",
    lavender: "#967BB6",
    mustard: "#D4A017",
    terracotta: "#C15F3C",
    "blush pink": "#FFB7C5",
    "baby blue": "#89CFF0",
    cream: "#FFFDD0",
    gold: "#C9A84C",
    silver: "#C0C0C0",
    "off white": "#FAF7F0",
  };

  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing[3] }}>
      {colorList.map((c, i) => {
        const hex = colorMap[c.toLowerCase()] ?? "#888888";
        return (
          <View key={i} style={{ alignItems: "center", gap: spacing[1] }}>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: borderRadius.full,
                backgroundColor: hex,
                borderWidth: 2,
                borderColor: colors.border,
              }}
            />
            <ThemedText variant="caption" center style={{ maxWidth: 60 }}>
              {c}
            </ThemedText>
          </View>
        );
      })}
    </View>
  );
}

function TrendCard({ trend }: { trend: TrendDNA["currentTrends"][0] }) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;

  return (
    <Card variant="cartoon" padding="md">
      <View style={{ gap: spacing[2] }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <View style={{ flex: 1, gap: spacing[1] }}>
            <ThemedText variant="h3">{trend.name}</ThemedText>
            <ThemedText variant="caption" muted>{trend.category}</ThemedText>
          </View>
          {/* Viral score badge */}
          <View
            style={{
              backgroundColor: trend.viralScore >= 85 ? colors.accent : colors.accentLight,
              paddingHorizontal: spacing[3],
              paddingVertical: spacing[1],
              borderRadius: borderRadius.full,
              minWidth: 50,
              alignItems: "center",
            }}
          >
            <ThemedText
              variant="caption"
              style={{
                color: trend.viralScore >= 85 ? colors.background : colors.accent,
                fontWeight: "700",
              }}
            >
              🔥 {trend.viralScore}
            </ThemedText>
          </View>
        </View>

        <ThemedText variant="body">{trend.description}</ThemedText>

        {trend.platforms?.length > 0 && (
          <View style={{ flexDirection: "row", gap: spacing[2] }}>
            {trend.platforms.map((p, i) => (
              <View
                key={i}
                style={{
                  backgroundColor: colors.backgroundSecondary,
                  paddingHorizontal: spacing[2],
                  paddingVertical: 2,
                  borderRadius: borderRadius.sm,
                }}
              >
                <ThemedText variant="caption" muted>{p}</ThemedText>
              </View>
            ))}
          </View>
        )}
      </View>
    </Card>
  );
}

function ConnectSocialRow({
  platform,
  connected,
  onConnect,
  onDisconnect,
}: {
  platform: typeof SOCIAL_PLATFORMS[number];
  connected?: ConnectedAccount;
  onConnect: (platformId: string, username: string) => void;
  onDisconnect: (platformId: string) => void;
}) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState(connected?.username ?? "");
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  if (connected && !editing) {
    return (
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingVertical: spacing[3],
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing[3] }}>
          <ThemedText style={{ fontSize: 22 }}>{platform.icon}</ThemedText>
          <View>
            <ThemedText variant="body">{platform.name}</ThemedText>
            <ThemedText variant="caption" style={{ color: colors.accent }}>
              @{connected.username}
            </ThemedText>
          </View>
        </View>
        <Pressable
          onPress={() => onDisconnect(platform.id)}
          style={{
            paddingHorizontal: spacing[3],
            paddingVertical: spacing[1],
            borderRadius: borderRadius.full,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <ThemedText variant="caption" muted>Disconnect</ThemedText>
        </Pressable>
      </View>
    );
  }

  if (editing) {
    return (
      <View style={{ paddingVertical: spacing[3], gap: spacing[2] }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing[3] }}>
          <ThemedText style={{ fontSize: 22 }}>{platform.icon}</ThemedText>
          <ThemedText variant="body">{platform.name}</ThemedText>
        </View>
        <View style={{ flexDirection: "row", gap: spacing[2] }}>
          <TextInput
            ref={inputRef}
            value={username}
            onChangeText={setUsername}
            placeholder={`@${platform.id}_username`}
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            style={{
              flex: 1,
              height: 40,
              borderWidth: 1.5,
              borderColor: colors.accent,
              borderRadius: borderRadius.md,
              paddingHorizontal: spacing[3],
              color: colors.text,
              backgroundColor: colors.surface,
              fontFamily: "DMSans_400Regular",
              fontSize: 14,
            }}
          />
          <Pressable
            onPress={() => {
              if (username.trim()) {
                onConnect(platform.id, username.trim().replace(/^@/, ""));
              }
              setEditing(false);
            }}
            style={{
              backgroundColor: colors.accent,
              paddingHorizontal: spacing[4],
              borderRadius: borderRadius.md,
              justifyContent: "center",
            }}
          >
            <ThemedText variant="caption" style={{ color: colors.background, fontWeight: "700" }}>
              Save
            </ThemedText>
          </Pressable>
          <Pressable
            onPress={() => { setUsername(connected?.username ?? ""); setEditing(false); }}
            style={{ justifyContent: "center", paddingHorizontal: spacing[2] }}
          >
            <ThemedText variant="caption" muted>Cancel</ThemedText>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <Pressable
      onPress={() => setEditing(true)}
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: spacing[3],
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing[3] }}>
        <ThemedText style={{ fontSize: 22 }}>{platform.icon}</ThemedText>
        <ThemedText variant="body" muted>{platform.name}</ThemedText>
      </View>
      <View
        style={{
          paddingHorizontal: spacing[3],
          paddingVertical: spacing[1],
          borderRadius: borderRadius.full,
          borderWidth: 1,
          borderColor: colors.accent,
        }}
      >
        <ThemedText variant="caption" style={{ color: colors.accent }}>Connect</ThemedText>
      </View>
    </Pressable>
  );
}

// ─── Main Screen ─────────────────────────────────────────────

export default function TrendDNAScreen() {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;

  const trendDNA = useTrendStore((s) => s.trendDNA);
  const isGenerating = useTrendStore((s) => s.isGenerating);
  const generatingProgress = useTrendStore((s) => s.generatingProgress);
  const lastRefreshed = useTrendStore((s) => s.lastRefreshed);
  const setTrendDNA = useTrendStore((s) => s.setTrendDNA);
  const setGenerating = useTrendStore((s) => s.setGenerating);
  const loadFromStorage = useTrendStore((s) => s.loadFromStorage);

  const [connectedAccounts, setConnectedAccounts] = useState<ConnectedAccount[]>([]);

  // Load connected accounts + trend DNA from storage on mount
  useEffect(() => {
    loadFromStorage();
    AsyncStorage.getItem(STORAGE_KEYS.CONNECTED_SOCIALS).then((val) => {
      if (val) setConnectedAccounts(JSON.parse(val));
    });
  }, []);

  // ─── Connect / disconnect ─────────────────────────────────

  const handleConnect = async (platformId: string, username: string) => {
    try {
      await fetch(`${API_BASE_URL}/api/social/connect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ platform: platformId, username }),
      });
      const updated = [
        ...connectedAccounts.filter((a) => a.platform !== platformId),
        { platform: platformId, username },
      ];
      setConnectedAccounts(updated);
      await AsyncStorage.setItem(STORAGE_KEYS.CONNECTED_SOCIALS, JSON.stringify(updated));
    } catch (e) {
      Alert.alert("Error", "Could not connect account. Please try again.");
    }
  };

  const handleDisconnect = async (platformId: string) => {
    const updated = connectedAccounts.filter((a) => a.platform !== platformId);
    setConnectedAccounts(updated);
    await AsyncStorage.setItem(STORAGE_KEYS.CONNECTED_SOCIALS, JSON.stringify(updated));
  };

  // ─── SSE refresh ─────────────────────────────────────────

  const handleRefresh = async () => {
    if (isGenerating) return;
    setGenerating(true, "Starting refresh…");

    try {
      // 1. Trigger scraping (get jobIds)
      const refreshRes = await fetch(`${API_BASE_URL}/api/social/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const { jobIds = [] } = await refreshRes.json();

      // 2. Stream generate-trend-dna
      const response = await fetch(`${API_BASE_URL}/api/social/generate-trend-dna`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobIds }),
      });

      const reader = response.body!.getReader();
      const dec = new TextDecoder();
      let buf = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const raw = line.slice(6).trim();
          if (raw === "[DONE]") continue;
          try {
            const evt = JSON.parse(raw);
            if (evt.type === "stage") {
              setGenerating(true, evt.stage);
            } else if (evt.type === "result" && evt.trendDNA) {
              await setTrendDNA(evt.trendDNA);
              setGenerating(false, "");
            }
          } catch {}
        }
      }
    } catch (err) {
      Alert.alert("Refresh failed", "Could not update your Trend DNA. Please try again.");
    } finally {
      setGenerating(false, "");
    }
  };

  // ─── Render ───────────────────────────────────────────────

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{ padding: spacing[6], gap: spacing[6] }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={{ gap: spacing[1] }}>
          <ThemedText variant="display">Your Trend DNA ✨</ThemedText>
          <ThemedText variant="bodySmall" muted>
            {lastRefreshed
              ? `Last updated ${relativeDate(lastRefreshed)}`
              : "Connect your socials to get started"}
          </ThemedText>
        </View>

        {/* Refresh button / generating progress */}
        {isGenerating ? (
          <Card variant="elevated" padding="md">
            <View style={{ gap: spacing[2] }}>
              <ThemedText variant="label">✨ Analysing your style pulse…</ThemedText>
              <ThemedText variant="body" muted>{generatingProgress}</ThemedText>
            </View>
          </Card>
        ) : (
          <Button
            label={trendDNA ? "Refresh Trend DNA 🔄" : "Generate My Trend DNA ✨"}
            onPress={handleRefresh}
            fullWidth
          />
        )}

        {/* Trend DNA content */}
        {trendDNA && (
          <>
            {/* Aesthetic */}
            <View style={{ gap: spacing[3] }}>
              <SectionHeader label="Your Aesthetic" />
              <AestheticPills items={trendDNA.aesthetic ?? []} />
            </View>

            <ThemeDivider />

            {/* Style insights */}
            <View style={{ gap: spacing[3] }}>
              <SectionHeader label="Style Insights" />
              <Card variant="elevated" padding="md">
                <ThemedText variant="body" style={{ lineHeight: 22 }}>
                  {trendDNA.styleInsights}
                </ThemedText>
              </Card>
            </View>

            <ThemeDivider />

            {/* Weekly highlights */}
            {trendDNA.weeklyHighlights?.length > 0 && (
              <View style={{ gap: spacing[3] }}>
                <SectionHeader label="This Week's Highlights" />
                <View style={{ gap: spacing[3] }}>
                  {trendDNA.weeklyHighlights.map((h, i) => (
                    <View
                      key={i}
                      style={{
                        flexDirection: "row",
                        gap: spacing[3],
                        backgroundColor: colors.backgroundSecondary,
                        borderRadius: borderRadius.md,
                        padding: spacing[4],
                      }}
                    >
                      <ThemedText style={{ fontSize: 16 }}>💡</ThemedText>
                      <ThemedText variant="body" style={{ flex: 1, lineHeight: 20 }}>
                        {h}
                      </ThemedText>
                    </View>
                  ))}
                </View>
              </View>
            )}

            <ThemeDivider />

            {/* Trending colors */}
            {trendDNA.trendingColors?.length > 0 && (
              <View style={{ gap: spacing[3] }}>
                <SectionHeader label="Your Colour Palette" />
                <ColorChips colors={trendDNA.trendingColors} />
              </View>
            )}

            <ThemeDivider />

            {/* Trending items */}
            {trendDNA.trendingItems?.length > 0 && (
              <View style={{ gap: spacing[3] }}>
                <SectionHeader label="Trending for You" />
                <View style={{ gap: spacing[2] }}>
                  {trendDNA.trendingItems.map((item, i) => (
                    <View
                      key={i}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: spacing[3],
                        paddingVertical: spacing[2],
                        borderBottomWidth: i < trendDNA.trendingItems.length - 1 ? 1 : 0,
                        borderBottomColor: colors.border,
                      }}
                    >
                      <View
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: borderRadius.full,
                          backgroundColor: colors.accentLight,
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <ThemedText variant="caption" style={{ color: colors.accent, fontWeight: "700" }}>
                          {i + 1}
                        </ThemedText>
                      </View>
                      <ThemedText variant="body">{item}</ThemedText>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Items to avoid */}
            {trendDNA.avoidItems?.length > 0 && (
              <View style={{ gap: spacing[3] }}>
                <SectionHeader label="Skip These 🙅‍♀️" />
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing[2] }}>
                  {trendDNA.avoidItems.map((item, i) => (
                    <View
                      key={i}
                      style={{
                        backgroundColor: colors.backgroundSecondary,
                        paddingHorizontal: spacing[3],
                        paddingVertical: spacing[1],
                        borderRadius: borderRadius.full,
                        borderWidth: 1,
                        borderColor: colors.border,
                      }}
                    >
                      <ThemedText variant="caption" muted>
                        ✕ {item}
                      </ThemedText>
                    </View>
                  ))}
                </View>
              </View>
            )}

            <ThemeDivider />

            {/* Current trends */}
            {trendDNA.currentTrends?.length > 0 && (
              <View style={{ gap: spacing[3] }}>
                <SectionHeader label="Trending Now" />
                <View style={{ gap: spacing[3] }}>
                  {trendDNA.currentTrends.map((t, i) => (
                    <TrendCard key={i} trend={t} />
                  ))}
                </View>
              </View>
            )}

            {/* Meta */}
            <Card variant="cartoon" padding="md">
              <View style={{ gap: spacing[2] }}>
                <ThemedText variant="caption" muted center>
                  {trendDNA.postsAnalyzed > 0
                    ? `Analysed ${trendDNA.postsAnalyzed} posts from ${trendDNA.connectedPlatforms?.join(", ")}`
                    : "Sample data — connect your socials for personalised results"}
                </ThemedText>
                {trendDNA.generatedAt && (
                  <ThemedText variant="caption" muted center>
                    Generated {relativeDate(trendDNA.generatedAt)}
                  </ThemedText>
                )}
              </View>
            </Card>
          </>
        )}

        <ThemeDivider />

        {/* Connect socials */}
        <View style={{ gap: spacing[3] }}>
          <SectionHeader label="Connected Socials" />
          <ThemedText variant="body" muted>
            Link your accounts so Colette can track what's trending for you weekly.
          </ThemedText>
          <Card variant="elevated" padding="md">
            {SOCIAL_PLATFORMS.map((platform, i) => (
              <View key={platform.id}>
                <ConnectSocialRow
                  platform={platform}
                  connected={connectedAccounts.find((a) => a.platform === platform.id)}
                  onConnect={handleConnect}
                  onDisconnect={handleDisconnect}
                />
                {i < SOCIAL_PLATFORMS.length - 1 && (
                  <View style={{ height: 1, backgroundColor: colors.border }} />
                )}
              </View>
            ))}
          </Card>
        </View>

        {/* Bottom padding */}
        <View style={{ height: spacing[8] }} />
      </ScrollView>
    </SafeAreaView>
  );
}
