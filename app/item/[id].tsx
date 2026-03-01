/**
 * Item Detail Screen
 * - Cartoon / original photo toggle with swipe gesture
 * - Full tag display: category, formality, season, colors, style tags, fabric, brand
 * - Wear today (log worn), Try On (navigate to studio), Edit Tags, Delete
 * - Outfit history + wear count stats
 */
import React, { useState, useCallback } from "react";
import {
  View,
  ScrollView,
  Pressable,
  Alert,
  Share,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { useLocalSearchParams, router } from "expo-router";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  FadeIn,
} from "react-native-reanimated";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ui/ThemedText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TagPill } from "@/components/ui/TagPill";
import { useClosetStore } from "@/store/closetStore";

const SEASON_EMOJI: Record<string, string> = {
  spring: "🌸", summer: "☀️", fall: "🍂", winter: "❄️",
};

const COLOR_MAP: Record<string, string> = {
  black: "#1a1a1a", white: "#ffffff", red: "#e74c3c", pink: "#FFB6C1",
  "hot pink": "#FF69B4", rose: "#E91E63", coral: "#FF6B6B", orange: "#FF9800",
  yellow: "#FFD700", green: "#4CAF50", sage: "#8FBC8F", olive: "#808000",
  blue: "#2196F3", navy: "#001F5B", purple: "#9C27B0", lavender: "#E6E6FA",
  beige: "#F5DEB3", cream: "#FFFDD0", tan: "#D2B48C", brown: "#795548",
  grey: "#9E9E9E", gray: "#9E9E9E", silver: "#C0C0C0", gold: "#FFD700",
  mint: "#98FF98", teal: "#008080",
};

export default function ItemDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;

  const { items, logWorn, removeItem } = useClosetStore();
  const item = items.find((i) => i.id === id);

  const [showOriginal, setShowOriginal] = useState(false);
  const [wornToday, setWornToday] = useState(false);

  // Button spring
  const wearScale = useSharedValue(1);
  const wearStyle = useAnimatedStyle(() => ({
    transform: [{ scale: wearScale.value }],
  }));

  const handleWearToday = useCallback(async () => {
    if (!item || wornToday) return;
    wearScale.value = withSpring(1.08, { damping: 10 }, () => {
      wearScale.value = withSpring(1);
    });
    await logWorn(item.id);
    setWornToday(true);
  }, [item, wornToday, logWorn]);

  const handleDelete = useCallback(() => {
    Alert.alert(
      "Remove Item",
      "Remove this item from your closet? This can't be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            await removeItem(item!.id);
            router.back();
          },
        },
      ]
    );
  }, [item, removeItem]);

  if (!item) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ThemedText variant="body" muted>Item not found.</ThemedText>
          <Button label="Go Back" variant="ghost" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  const hasCartoon = !!item.cartoonPhotoUrl && !item.cartoonPhotoUrl.startsWith("data:");
  const hasOriginal = !!item.originalPhotoUrl && !item.originalPhotoUrl.startsWith("data:");
  const displayUri = showOriginal && hasOriginal
    ? item.originalPhotoUrl
    : (hasCartoon ? item.cartoonPhotoUrl! : (hasOriginal ? item.originalPhotoUrl : undefined));

  const hasTryOn = !!item.tryOnRenderUrl;
  const lastWornFormatted = item.lastWorn
    ? new Date(item.lastWorn).toLocaleDateString("en-US", {
        month: "short", day: "numeric", year: "numeric",
      })
    : "Never";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["bottom"]}>
      <ScrollView
        contentContainerStyle={{ gap: spacing[5], paddingBottom: spacing[10] }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Hero image ── */}
        <Animated.View entering={FadeIn.duration(300)}>
          <View
            style={{
              width: "100%",
              aspectRatio: 1,
              backgroundColor: colors.backgroundSecondary,
            }}
          >
            {displayUri ? (
              <Image
                source={{ uri: displayUri }}
                style={{ width: "100%", height: "100%" }}
                contentFit="cover"
                transition={200}
              />
            ) : (
              <View
                style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
              >
                <ThemedText style={{ fontSize: 72 }}>👗</ThemedText>
              </View>
            )}

            {/* Photo toggle badge */}
            {hasCartoon && hasOriginal && (
              <Pressable
                onPress={() => setShowOriginal((v) => !v)}
                style={{
                  position: "absolute",
                  bottom: spacing[3],
                  right: spacing[3],
                  backgroundColor: "rgba(0,0,0,0.65)",
                  borderRadius: borderRadius.full,
                  paddingHorizontal: spacing[3],
                  paddingVertical: spacing[1] + 2,
                }}
              >
                <ThemedText style={{ fontSize: 12, color: "#fff" }}>
                  {showOriginal ? "🎨 Cartoon" : "📷 Original"}
                </ThemedText>
              </Pressable>
            )}

            {/* Try-on render badge */}
            {hasTryOn && (
              <View
                style={{
                  position: "absolute",
                  top: spacing[3],
                  left: spacing[3],
                  backgroundColor: colors.accent,
                  borderRadius: borderRadius.full,
                  paddingHorizontal: spacing[3],
                  paddingVertical: spacing[1],
                }}
              >
                <ThemedText style={{ fontSize: 11, color: colors.buttonPrimaryText, fontWeight: "700" }}>
                  TRY-ON READY
                </ThemedText>
              </View>
            )}
          </View>
        </Animated.View>

        <View style={{ paddingHorizontal: spacing[5], gap: spacing[5] }}>
          {/* ── Name + description ── */}
          <View style={{ gap: spacing[1] }}>
            <ThemedText
              variant="display"
              style={{ fontSize: 24, fontFamily: theme.typography.displayFont }}
            >
              {item.name}
            </ThemedText>
            {item.description ? (
              <ThemedText variant="body" muted>
                {item.description}
              </ThemedText>
            ) : null}
          </View>

          {/* ── Action buttons ── */}
          <View style={{ flexDirection: "row", gap: spacing[3] }}>
            <Animated.View style={[wearStyle, { flex: 1 }]}>
              <Button
                label={wornToday ? "Worn Today ✓" : "Wear Today 💕"}
                onPress={handleWearToday}
                variant={wornToday ? "secondary" : "primary"}
                fullWidth
                size="md"
              />
            </Animated.View>
            <Button
              label="Try On 👗"
              onPress={() => router.push("/try-on-studio")}
              variant="secondary"
              size="md"
              style={{ flex: 1 }}
            />
          </View>

          {/* ── Stats row ── */}
          <Card variant="flat" padding="md">
            <View style={{ flexDirection: "row", justifyContent: "space-around" }}>
              <StatCell label="Times Worn" value={String(item.timesWorn)} />
              <View style={{ width: 1, backgroundColor: colors.border }} />
              <StatCell label="Last Worn" value={lastWornFormatted} />
              {item.purchasePrice != null && (
                <>
                  <View style={{ width: 1, backgroundColor: colors.border }} />
                  <StatCell
                    label="Cost Per Wear"
                    value={
                      item.timesWorn > 0
                        ? `$${(item.purchasePrice / 100 / item.timesWorn).toFixed(2)}`
                        : "—"
                    }
                  />
                </>
              )}
            </View>
          </Card>

          {/* ── Details card ── */}
          <Card variant="flat" padding="md">
            <View style={{ gap: spacing[4] }}>
              {/* Category + Formality */}
              <View style={{ flexDirection: "row", gap: spacing[3] }}>
                <DetailRow label="Category" value={item.category} capitalize />
                <DetailRow label="Formality" value={item.formality} capitalize />
              </View>

              {/* Pattern + Fabric */}
              <View style={{ flexDirection: "row", gap: spacing[3] }}>
                {item.pattern && (
                  <DetailRow label="Pattern" value={item.pattern} capitalize />
                )}
                {item.fabric && (
                  <DetailRow label="Fabric" value={item.fabric} capitalize />
                )}
              </View>

              {/* Brand */}
              {item.brand && (
                <DetailRow label="Brand" value={item.brand} />
              )}
            </View>
          </Card>

          {/* ── Season chips ── */}
          {item.season.length > 0 && (
            <View style={{ gap: spacing[2] }}>
              <ThemedText variant="label">Seasons</ThemedText>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing[2] }}>
                {item.season.map((s) => (
                  <TagPill
                    key={s}
                    label={`${SEASON_EMOJI[s] ?? ""} ${s}`}
                    variant="accent"
                  />
                ))}
              </View>
            </View>
          )}

          {/* ── Colors ── */}
          {item.colors.length > 0 && (
            <View style={{ gap: spacing[2] }}>
              <ThemedText variant="label">Colors</ThemedText>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing[2], alignItems: "center" }}>
                {item.colors.map((color) => (
                  <View key={color} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <View
                      style={{
                        width: 16,
                        height: 16,
                        borderRadius: 16,
                        backgroundColor: COLOR_MAP[color.toLowerCase()] ?? colors.border,
                        borderWidth: 1,
                        borderColor: "rgba(0,0,0,0.15)",
                      }}
                    />
                    <ThemedText style={{ fontSize: 13, color: colors.textSecondary, textTransform: "capitalize" }}>
                      {color}
                    </ThemedText>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* ── Style tags ── */}
          {item.styleTags.length > 0 && (
            <View style={{ gap: spacing[2] }}>
              <ThemedText variant="label">Style Tags</ThemedText>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing[2] }}>
                {item.styleTags.map((tag) => (
                  <TagPill key={tag} label={tag} variant="muted" />
                ))}
              </View>
            </View>
          )}

          {/* ── Notes ── */}
          {item.notes && (
            <Card variant="flat" padding="md">
              <ThemedText variant="label">Notes</ThemedText>
              <ThemedText variant="body" muted style={{ marginTop: spacing[1] }}>
                {item.notes}
              </ThemedText>
            </Card>
          )}

          {/* ── Edit / Delete ── */}
          <View style={{ flexDirection: "row", gap: spacing[3] }}>
            <Button
              label="Edit Tags ✏️"
              variant="secondary"
              onPress={() => router.push(`/edit-tags/${item.id}`)}
              style={{ flex: 1 }}
            />
            <Button
              label="Remove 🗑️"
              variant="danger"
              onPress={handleDelete}
              style={{ flex: 1 }}
            />
          </View>

          {/* Added date */}
          <ThemedText variant="caption" muted center>
            Added{" "}
            {new Date(item.createdAt).toLocaleDateString("en-US", {
              month: "long", day: "numeric", year: "numeric",
            })}
          </ThemedText>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Sub-components ────────────────────────────────────────────

function StatCell({ label, value }: { label: string; value: string }) {
  const theme = useTheme();
  const { colors, spacing } = theme;
  return (
    <View style={{ alignItems: "center", gap: spacing[1], flex: 1 }}>
      <ThemedText
        style={{ fontSize: 18, fontWeight: "700", color: colors.textPrimary }}
      >
        {value}
      </ThemedText>
      <ThemedText variant="caption" muted>
        {label}
      </ThemedText>
    </View>
  );
}

function DetailRow({
  label,
  value,
  capitalize,
}: {
  label: string;
  value: string;
  capitalize?: boolean;
}) {
  const theme = useTheme();
  const { colors, spacing } = theme;
  return (
    <View style={{ gap: 2, flex: 1 }}>
      <ThemedText variant="caption" muted>{label}</ThemedText>
      <ThemedText
        style={{
          fontSize: 14,
          color: colors.textPrimary,
          fontWeight: "500",
          textTransform: capitalize ? "capitalize" : undefined,
        }}
      >
        {value}
      </ThemedText>
    </View>
  );
}
