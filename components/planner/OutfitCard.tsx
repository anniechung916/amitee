/**
 * OutfitCard — displays Claude's generated outfit suggestion.
 * Shows: name, description, item list, styling tips, flat-lay (if available),
 * color story, weather note, and action buttons.
 */
import React, { useState } from "react";
import { View, Pressable, ScrollView } from "react-native";
import { Image } from "expo-image";
import Animated, { FadeIn, SlideInUp } from "react-native-reanimated";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ui/ThemedText";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { TagPill } from "@/components/ui/TagPill";
import type { DailyPlan, OutfitItem } from "@/store/plannerStore";

const CATEGORY_ICONS: Record<string, string> = {
  tops: "👕", bottoms: "👖", dresses: "👗", outerwear: "🧥",
  shoes: "👟", accessories: "🎀", bags: "👜", activewear: "🏃",
  swimwear: "👙", sleepwear: "😴", underwear: "🩲", jewelry: "💍",
};

interface OutfitCardProps {
  plan: DailyPlan;
  onWearToday: () => void;
  onRegenerateOutfit: () => void;
  onGenerateFlatLay: () => void;
  isGeneratingFlatLay?: boolean;
  isToday?: boolean;
}

export function OutfitCard({
  plan,
  onWearToday,
  onRegenerateOutfit,
  onGenerateFlatLay,
  isGeneratingFlatLay = false,
  isToday = false,
}: OutfitCardProps) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;
  const [tipsExpanded, setTipsExpanded] = useState(false);

  const hasFlatLay =
    !!plan.flatLayUrl && !plan.flatLayUrl.startsWith("data:");

  return (
    <Animated.View entering={SlideInUp.springify().damping(20).stiffness(180)}>
      <Card variant="cartoon" padding="none">
        {/* ── Flat-lay / hero ── */}
        {hasFlatLay ? (
          <View
            style={{
              width: "100%",
              aspectRatio: 1,
              backgroundColor: colors.backgroundSecondary,
              borderTopLeftRadius: borderRadius.cartoonCard,
              borderTopRightRadius: borderRadius.cartoonCard,
              overflow: "hidden",
            }}
          >
            <Image
              source={{ uri: plan.flatLayUrl! }}
              style={{ width: "100%", height: "100%" }}
              contentFit="cover"
              transition={300}
            />
          </View>
        ) : (
          <View
            style={{
              width: "100%",
              height: 100,
              backgroundColor: colors.backgroundSecondary,
              borderTopLeftRadius: borderRadius.cartoonCard,
              borderTopRightRadius: borderRadius.cartoonCard,
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "row",
              gap: spacing[2],
            }}
          >
            {plan.outfitItems.slice(0, 4).map((item, i) => (
              <Animated.View
                key={i}
                entering={FadeIn.delay(i * 80).duration(300)}
              >
                <ThemedText style={{ fontSize: 36 }}>
                  {CATEGORY_ICONS[item.category] ?? "👗"}
                </ThemedText>
              </Animated.View>
            ))}
          </View>
        )}

        {/* ── Card body ── */}
        <View style={{ padding: spacing[4], gap: spacing[4] }}>
          {/* Outfit name + worn badge */}
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
            <View style={{ flex: 1, gap: spacing[1] }}>
              <ThemedText
                variant="display"
                style={{
                  fontSize: 20,
                  fontFamily: theme.typography.displayFont,
                }}
              >
                {plan.outfitName}
              </ThemedText>
              <ThemedText variant="body" muted style={{ fontSize: 13 }}>
                {plan.outfitDescription}
              </ThemedText>
            </View>
            {plan.worn && (
              <View
                style={{
                  backgroundColor: colors.success,
                  borderRadius: borderRadius.full,
                  paddingHorizontal: spacing[3],
                  paddingVertical: spacing[1],
                  marginLeft: spacing[2],
                }}
              >
                <ThemedText style={{ fontSize: 11, color: "#fff", fontWeight: "700" }}>
                  WORN ✓
                </ThemedText>
              </View>
            )}
          </View>

          {/* ── Item list ── */}
          <View style={{ gap: spacing[2] }}>
            {plan.outfitItems.map((item, i) => (
              <OutfitItemRow key={i} item={item} />
            ))}
          </View>

          {/* ── Color story + weather note ── */}
          {(plan.colorStory || plan.weatherNote) && (
            <View
              style={{
                backgroundColor: colors.backgroundSecondary,
                borderRadius: borderRadius.md,
                padding: spacing[3],
                gap: spacing[2],
              }}
            >
              {plan.colorStory && (
                <ThemedText style={{ fontSize: 12, color: colors.textSecondary }}>
                  🎨 {plan.colorStory}
                </ThemedText>
              )}
              {plan.weatherNote && (
                <ThemedText style={{ fontSize: 12, color: colors.textSecondary }}>
                  🌡️ {plan.weatherNote}
                </ThemedText>
              )}
            </View>
          )}

          {/* ── Styling tips (expandable) ── */}
          {plan.stylingTips.length > 0 && (
            <Pressable
              onPress={() => setTipsExpanded((v) => !v)}
              style={{
                gap: spacing[2],
                borderTopWidth: 1,
                borderTopColor: colors.borderLight,
                paddingTop: spacing[3],
              }}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <ThemedText variant="label">
                  Colette's Styling Tips {theme.decorative.sparkleEmoji}
                </ThemedText>
                <ThemedText style={{ fontSize: 12, color: colors.textTertiary }}>
                  {tipsExpanded ? "▲" : "▼"}
                </ThemedText>
              </View>
              {tipsExpanded &&
                plan.stylingTips.map((tip, i) => (
                  <Animated.View
                    key={i}
                    entering={FadeIn.delay(i * 60).duration(200)}
                  >
                    <ThemedText style={{ fontSize: 13, color: colors.textSecondary }}>
                      • {tip}
                    </ThemedText>
                  </Animated.View>
                ))}
            </Pressable>
          )}

          {/* ── Actions ── */}
          <View style={{ gap: spacing[2] }}>
            {isToday && !plan.worn && (
              <Button
                label="Wear This Today 💕"
                onPress={onWearToday}
                fullWidth
              />
            )}
            <View style={{ flexDirection: "row", gap: spacing[2] }}>
              {!hasFlatLay && (
                <Button
                  label={isGeneratingFlatLay ? "Creating..." : "Flat-lay 🎨"}
                  variant="secondary"
                  onPress={onGenerateFlatLay}
                  disabled={isGeneratingFlatLay}
                  style={{ flex: 1 }}
                  size="sm"
                />
              )}
              <Button
                label="New Look ↺"
                variant="ghost"
                onPress={onRegenerateOutfit}
                style={{ flex: 1 }}
                size="sm"
              />
            </View>
          </View>
        </View>
      </Card>
    </Animated.View>
  );
}

// ── Sub-components ────────────────────────────────────────────

function OutfitItemRow({ item }: { item: OutfitItem }) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;
  const icon = CATEGORY_ICONS[item.category] ?? "👗";

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "flex-start",
        gap: spacing[3],
        backgroundColor: colors.backgroundSecondary,
        borderRadius: borderRadius.md,
        padding: spacing[3],
      }}
    >
      {/* Icon */}
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: borderRadius.md,
          backgroundColor: colors.surface,
          alignItems: "center",
          justifyContent: "center",
          borderWidth: 1,
          borderColor: colors.border,
          flexShrink: 0,
        }}
      >
        <ThemedText style={{ fontSize: 18 }}>{icon}</ThemedText>
      </View>

      {/* Details */}
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing[2] }}>
          <ThemedText style={{ fontSize: 13, fontWeight: "600", color: colors.textPrimary }}>
            {item.name}
          </ThemedText>
          {!item.owned && (
            <View
              style={{
                backgroundColor: colors.accentLight,
                borderRadius: borderRadius.sm,
                paddingHorizontal: 4,
                paddingVertical: 1,
              }}
            >
              <ThemedText style={{ fontSize: 9, color: colors.accentDark, fontWeight: "700" }}>
                SUGGEST
              </ThemedText>
            </View>
          )}
        </View>
        <ThemedText style={{ fontSize: 12, color: colors.textTertiary }}>
          {item.matchReason}
        </ThemedText>
      </View>
    </View>
  );
}
