/**
 * Onboarding Step 3 — Social Media Connect
 * User connects Instagram, TikTok, Pinterest, Twitter/X.
 * Apify scrapes followed accounts for trend intelligence.
 */
import React, { useState } from "react";
import {
  View,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import Animated, { FadeInUp } from "react-native-reanimated";
import { useTheme } from "@/hooks/useTheme";
import { useUser, ConnectedSocial } from "@/context/UserContext";
import { ThemedText } from "@/components/ui/ThemedText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { StepHeader } from "@/components/onboarding/StepHeader";
import { SOCIAL_PLATFORMS, SocialPlatformId, API_BASE_URL } from "@/constants/config";

interface PlatformState {
  connected: boolean;
  username: string;
  loading: boolean;
  error?: string;
}

const PLATFORM_COLORS: Record<SocialPlatformId, string> = {
  instagram: "#E1306C",
  tiktok: "#010101",
  pinterest: "#E60023",
  twitter: "#1DA1F2",
};

const PLATFORM_BG: Record<SocialPlatformId, string> = {
  instagram: "#FFF0F5",
  tiktok: "#F0F0F0",
  pinterest: "#FFF0F0",
  twitter: "#F0F8FF",
};

export default function SocialConnectScreen() {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;
  const { addConnectedSocial, updateProfile } = useUser();

  const [platformStates, setPlatformStates] = useState<
    Record<SocialPlatformId, PlatformState>
  >({
    instagram: { connected: false, username: "", loading: false },
    tiktok: { connected: false, username: "", loading: false },
    pinterest: { connected: false, username: "", loading: false },
    twitter: { connected: false, username: "", loading: false },
  });

  const [isScraping, setIsScraping] = useState(false);
  const connectedCount = Object.values(platformStates).filter(
    (s) => s.connected
  ).length;

  const connectPlatform = async (platformId: SocialPlatformId) => {
    const state = platformStates[platformId];
    if (!state.username.trim()) {
      setPlatformStates((prev) => ({
        ...prev,
        [platformId]: { ...prev[platformId], error: "Enter your username" },
      }));
      return;
    }

    setPlatformStates((prev) => ({
      ...prev,
      [platformId]: { ...prev[platformId], loading: true, error: undefined },
    }));

    try {
      // Call backend to verify username exists and queue scraping
      const res = await fetch(`${API_BASE_URL}/api/social/connect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: platformId,
          username: state.username.trim().replace("@", ""),
        }),
      });

      if (res.ok) {
        const social: ConnectedSocial = {
          platform: platformId,
          username: state.username.trim().replace("@", ""),
          connectedAt: new Date().toISOString(),
        };
        await addConnectedSocial(social);
        setPlatformStates((prev) => ({
          ...prev,
          [platformId]: { ...prev[platformId], connected: true, loading: false },
        }));
      } else {
        const { error } = await res.json().catch(() => ({ error: "Connection failed" }));
        setPlatformStates((prev) => ({
          ...prev,
          [platformId]: {
            ...prev[platformId],
            loading: false,
            error: error ?? "Couldn't connect — check your username",
          },
        }));
      }
    } catch {
      // Offline — save locally anyway
      const social: ConnectedSocial = {
        platform: platformId,
        username: state.username.trim().replace("@", ""),
        connectedAt: new Date().toISOString(),
      };
      await addConnectedSocial(social);
      setPlatformStates((prev) => ({
        ...prev,
        [platformId]: {
          ...prev[platformId],
          connected: true,
          loading: false,
        },
      }));
    }
  };

  const disconnectPlatform = (platformId: SocialPlatformId) => {
    setPlatformStates((prev) => ({
      ...prev,
      [platformId]: {
        connected: false,
        username: "",
        loading: false,
        error: undefined,
      },
    }));
  };

  const handleContinue = async () => {
    if (connectedCount > 0) {
      // Kick off background trend scraping
      setIsScraping(true);
      try {
        const connected = SOCIAL_PLATFORMS.filter(
          (p) => platformStates[p.id].connected
        ).map((p) => ({
          platform: p.id,
          username: platformStates[p.id].username,
        }));

        await fetch(`${API_BASE_URL}/api/social/start-scraping`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accounts: connected }),
        }).catch(() => {}); // Best effort
      } finally {
        setIsScraping(false);
      }
    }

    await updateProfile({ onboardingStep: 3 });
    router.push("/onboarding/theme-settings");
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.background }}
      edges={["top"]}
    >
      <ScrollView
        contentContainerStyle={{
          padding: spacing[6],
          gap: spacing[5],
          paddingBottom: spacing[12],
        }}
      >
        <StepHeader
          step={2}
          total={4}
          title="Social Connect"
          subtitle="Connect your socials so we can track trends from accounts you follow."
          emoji="📱"
        />

        <ThemedText variant="body" muted>
          Enter your username for each platform. We'll scrape recent fashion
          posts from the accounts you follow to build your{" "}
          <ThemedText variant="body" bold color={colors.accent}>
            Trend DNA
          </ThemedText>
          .
        </ThemedText>

        <View style={{ gap: spacing[3] }}>
          {SOCIAL_PLATFORMS.map(({ id, name, icon }, index) => {
            const state = platformStates[id];
            const platformColor = PLATFORM_COLORS[id];
            const bgColor =
              theme.name === "y2k"
                ? colors.surface
                : PLATFORM_BG[id];

            return (
              <Animated.View
                key={id}
                entering={FadeInUp.delay(index * 80).springify()}
              >
                <Card
                  variant={state.connected ? "cartoon" : "flat"}
                  padding="md"
                  style={
                    state.connected
                      ? { borderColor: platformColor }
                      : undefined
                  }
                >
                  <View style={{ gap: spacing[3] }}>
                    {/* Platform header */}
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: spacing[3],
                        }}
                      >
                        <View
                          style={{
                            width: 42,
                            height: 42,
                            borderRadius: borderRadius.lg,
                            backgroundColor: bgColor,
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <ThemedText style={{ fontSize: 22 }}>
                            {icon}
                          </ThemedText>
                        </View>
                        <ThemedText variant="h3">{name}</ThemedText>
                      </View>

                      {state.connected && (
                        <Pressable
                          onPress={() => disconnectPlatform(id)}
                          style={{
                            paddingHorizontal: spacing[3],
                            paddingVertical: spacing[1],
                            borderRadius: borderRadius.full,
                            backgroundColor: colors.backgroundSecondary,
                          }}
                        >
                          <ThemedText
                            variant="caption"
                            color={colors.textTertiary}
                          >
                            Disconnect
                          </ThemedText>
                        </Pressable>
                      )}
                    </View>

                    {/* Connection form */}
                    {!state.connected ? (
                      <View
                        style={{
                          flexDirection: "row",
                          gap: spacing[2],
                          alignItems: "flex-start",
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <Input
                            placeholder={`@your_username`}
                            value={state.username}
                            onChangeText={(v) =>
                              setPlatformStates((prev) => ({
                                ...prev,
                                [id]: {
                                  ...prev[id],
                                  username: v,
                                  error: undefined,
                                },
                              }))
                            }
                            error={state.error}
                            autoCapitalize="none"
                            autoCorrect={false}
                          />
                        </View>
                        <Button
                          label={state.loading ? "" : "Connect"}
                          onPress={() => connectPlatform(id)}
                          loading={state.loading}
                          disabled={state.loading}
                          size="md"
                          style={{ marginTop: 0 }}
                        />
                      </View>
                    ) : (
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: spacing[2],
                        }}
                      >
                        <ThemedText style={{ fontSize: 16 }}>✅</ThemedText>
                        <ThemedText
                          variant="body"
                          color={colors.success}
                          bold
                        >
                          @{state.username}
                        </ThemedText>
                      </View>
                    )}
                  </View>
                </Card>
              </Animated.View>
            );
          })}
        </View>

        {/* Privacy note */}
        <Card variant="flat" padding="sm">
          <ThemedText variant="caption" center>
            🔒 We only read public posts from accounts you follow. Your login
            credentials are never requested or stored.
          </ThemedText>
        </Card>

        {/* Status indicator */}
        {connectedCount > 0 && (
          <Animated.View entering={FadeInUp.springify()}>
            <ThemedText variant="body" center color={colors.accent} bold>
              {connectedCount} platform{connectedCount > 1 ? "s" : ""} connected{" "}
              {theme.decorative.sparkleEmoji}
            </ThemedText>
          </Animated.View>
        )}

        {/* Actions */}
        <View style={{ gap: spacing[3] }}>
          <Button
            label={
              isScraping
                ? "Setting up trend tracking..."
                : connectedCount > 0
                ? "Continue →"
                : "Skip for now →"
            }
            onPress={handleContinue}
            loading={isScraping}
            disabled={isScraping}
            fullWidth
            size="lg"
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
