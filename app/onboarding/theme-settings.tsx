/**
 * Onboarding Step 4 — Theme + Shopping Settings
 * Theme picker (Coquette/Y2K) + shopping autonomy, budget, enabled stores.
 */
import React, { useState } from "react";
import {
  View,
  ScrollView,
  Pressable,
  Switch,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import Animated, { FadeIn, FadeInUp } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "@/hooks/useTheme";
import { useThemeContext } from "@/context/ThemeContext";
import { useUser, ShoppingSettings } from "@/context/UserContext";
import { ThemedText } from "@/components/ui/ThemedText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StepHeader } from "@/components/onboarding/StepHeader";
import { ThemeDivider } from "@/components/decorative/BowDivider";
import {
  RETAILERS,
  AUTONOMY_MODES,
  AUTONOMY_LABELS,
  AutonomyMode,
  RetailerId,
  CLOTHING_CATEGORIES,
  ClothingCategory,
} from "@/constants/config";
import { ThemeName } from "@/constants/themes";

// ─── Theme Preview Cards ──────────────────────────────────────

function ThemePreviewCard({
  name,
  selected,
  onSelect,
}: {
  name: ThemeName;
  selected: boolean;
  onSelect: () => void;
}) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;

  const isCoquette = name === "coquette";
  const gradientColors: [string, string] = isCoquette
    ? ["#FFB6C1", "#E6E6FA"]
    : ["#FF00FF", "#00FFFF"];
  const label = isCoquette ? "Coquette 🎀" : "Y2K ✨";
  const description = isCoquette
    ? "Soft, feminine, romantic"
    : "Chrome, bold, iridescent";
  const preview = isCoquette ? "🌸🎀💕" : "🦋💜🌀";

  return (
    <Pressable
      onPress={onSelect}
      style={{
        flex: 1,
        borderRadius: borderRadius.xl,
        overflow: "hidden",
        borderWidth: selected ? 3 : 1.5,
        borderColor: selected ? colors.accent : colors.border,
      }}
    >
      <LinearGradient
        colors={gradientColors}
        style={{ padding: spacing[4], gap: spacing[3], alignItems: "center" }}
      >
        <ThemedText style={{ fontSize: 32 }}>{preview}</ThemedText>
        <ThemedText
          variant="h3"
          style={{
            color: isCoquette ? "#3D1A24" : "#0A0A0F",
            fontWeight: "700",
          }}
          center
        >
          {label}
        </ThemedText>
        <ThemedText
          variant="bodySmall"
          style={{ color: isCoquette ? "#8B4A5E" : "#1A0A1A" }}
          center
        >
          {description}
        </ThemedText>
        {selected && (
          <View
            style={{
              backgroundColor: isCoquette ? "#FF69B4" : "#FF00FF",
              paddingHorizontal: spacing[3],
              paddingVertical: spacing[1],
              borderRadius: borderRadius.full,
            }}
          >
            <ThemedText
              variant="tag"
              style={{ color: "#FFFFFF", fontWeight: "600" }}
            >
              Selected ✓
            </ThemedText>
          </View>
        )}
      </LinearGradient>
    </Pressable>
  );
}

// ─── Autonomy Selector ────────────────────────────────────────

function AutonomySelector({
  value,
  onChange,
}: {
  value: AutonomyMode;
  onChange: (mode: AutonomyMode) => void;
}) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;

  return (
    <View style={{ gap: spacing[2] }}>
      {Object.entries(AUTONOMY_LABELS).map(([mode, label]) => (
        <Pressable
          key={mode}
          onPress={() => onChange(mode as AutonomyMode)}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing[3],
            padding: spacing[3],
            borderRadius: borderRadius.lg,
            backgroundColor:
              value === mode ? colors.accentLight : colors.backgroundSecondary,
            borderWidth: 1.5,
            borderColor:
              value === mode ? colors.accent : "transparent",
          }}
        >
          <View
            style={{
              width: 20,
              height: 20,
              borderRadius: borderRadius.full,
              borderWidth: 2,
              borderColor: value === mode ? colors.accent : colors.border,
              backgroundColor: value === mode ? colors.accent : "transparent",
              alignItems: "center",
              justifyContent: "center",
            }}
          />
          <ThemedText
            variant="body"
            color={value === mode ? colors.accentDark : colors.textPrimary}
            bold={value === mode}
            style={{ flex: 1 }}
          >
            {label}
          </ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────

export default function ThemeSettingsScreen() {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;
  const { setTheme: setAppTheme, themeName } = useThemeContext();
  const { updateShoppingSettings, updateProfile, completeOnboarding } = useUser();

  const [selectedTheme, setSelectedTheme] = useState<ThemeName>(themeName);
  const [defaultAutonomy, setDefaultAutonomy] = useState<AutonomyMode>(
    AUTONOMY_MODES.ALWAYS_CONFIRM
  );
  const [enabledStores, setEnabledStores] = useState<Set<RetailerId>>(
    new Set(RETAILERS.filter((r) => r.enabled).map((r) => r.id))
  );
  const [monthlyBudget, setMonthlyBudget] = useState("300");
  const [perItemMax, setPerItemMax] = useState("100");
  const [isSaving, setIsSaving] = useState(false);

  const handleThemeSelect = async (name: ThemeName) => {
    setSelectedTheme(name);
    await setAppTheme(name);
  };

  const toggleStore = (id: RetailerId) => {
    setEnabledStores((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleFinish = async () => {
    setIsSaving(true);
    try {
      const settings: Partial<ShoppingSettings> = {
        enabledStores: Array.from(enabledStores),
        autonomyByCategory: {
          default: defaultAutonomy,
        },
        monthlyBudgetCap: Math.round(parseFloat(monthlyBudget || "0") * 100),
        perItemMax: Math.round(parseFloat(perItemMax || "0") * 100),
        sizingByStore: {},
      };

      await updateShoppingSettings(settings);
      await completeOnboarding();
      router.replace("/(tabs)");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.background }}
      edges={["top"]}
    >
      <ScrollView
        contentContainerStyle={{
          padding: spacing[6],
          gap: spacing[6],
          paddingBottom: spacing[12],
        }}
      >
        <StepHeader
          step={3}
          total={4}
          title="Your Settings"
          subtitle="Choose your theme and shopping preferences."
          emoji="⚙️"
        />

        {/* ── Theme picker ── */}
        <Animated.View entering={FadeInUp.delay(50).springify()}>
          <View style={{ gap: spacing[3] }}>
            <ThemedText variant="h3">Choose your theme</ThemedText>
            <View style={{ flexDirection: "row", gap: spacing[3] }}>
              <ThemePreviewCard
                name="coquette"
                selected={selectedTheme === "coquette"}
                onSelect={() => handleThemeSelect("coquette")}
              />
              <ThemePreviewCard
                name="y2k"
                selected={selectedTheme === "y2k"}
                onSelect={() => handleThemeSelect("y2k")}
              />
            </View>
          </View>
        </Animated.View>

        <ThemeDivider />

        {/* ── Shopping autonomy ── */}
        <Animated.View entering={FadeInUp.delay(100).springify()}>
          <Card variant="cartoon" padding="md">
            <View style={{ gap: spacing[4] }}>
              <View style={{ gap: spacing[1] }}>
                <ThemedText variant="h3">
                  Purchase Autonomy
                </ThemedText>
                <ThemedText variant="bodySmall">
                  How should Colette handle shopping recommendations by default?
                  You can customize per-category in Settings later.
                </ThemedText>
              </View>
              <AutonomySelector
                value={defaultAutonomy}
                onChange={setDefaultAutonomy}
              />
            </View>
          </Card>
        </Animated.View>

        {/* ── Budget caps ── */}
        <Animated.View entering={FadeInUp.delay(150).springify()}>
          <Card variant="cartoon" padding="md">
            <View style={{ gap: spacing[4] }}>
              <ThemedText variant="h3">Budget Limits</ThemedText>
              <View style={{ gap: spacing[3] }}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: spacing[3],
                  }}
                >
                  <ThemedText variant="body" style={{ flex: 1 }}>
                    Monthly cap
                  </ThemedText>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      backgroundColor: colors.inputBackground,
                      borderWidth: 1.5,
                      borderColor: colors.inputBorder,
                      borderRadius: borderRadius.lg,
                      paddingHorizontal: spacing[3],
                      height: 44,
                      gap: spacing[1],
                    }}
                  >
                    <ThemedText variant="body" bold>
                      $
                    </ThemedText>
                    <TextInput
                      value={monthlyBudget}
                      onChangeText={setMonthlyBudget}
                      keyboardType="decimal-pad"
                      style={{
                        fontFamily: theme.typography.bodyFont,
                        fontSize: theme.typography.size.base,
                        color: colors.textPrimary,
                        width: 70,
                        textAlign: "right",
                      }}
                    />
                  </View>
                </View>

                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: spacing[3],
                  }}
                >
                  <ThemedText variant="body" style={{ flex: 1 }}>
                    Per-item max
                  </ThemedText>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      backgroundColor: colors.inputBackground,
                      borderWidth: 1.5,
                      borderColor: colors.inputBorder,
                      borderRadius: borderRadius.lg,
                      paddingHorizontal: spacing[3],
                      height: 44,
                      gap: spacing[1],
                    }}
                  >
                    <ThemedText variant="body" bold>
                      $
                    </ThemedText>
                    <TextInput
                      value={perItemMax}
                      onChangeText={setPerItemMax}
                      keyboardType="decimal-pad"
                      style={{
                        fontFamily: theme.typography.bodyFont,
                        fontSize: theme.typography.size.base,
                        color: colors.textPrimary,
                        width: 70,
                        textAlign: "right",
                      }}
                    />
                  </View>
                </View>
              </View>
            </View>
          </Card>
        </Animated.View>

        {/* ── Enabled stores ── */}
        <Animated.View entering={FadeInUp.delay(200).springify()}>
          <Card variant="cartoon" padding="md">
            <View style={{ gap: spacing[4] }}>
              <ThemedText variant="h3">Enabled Stores</ThemedText>
              <View style={{ gap: spacing[2] }}>
                {RETAILERS.map(({ id, name, icon }) => (
                  <Pressable
                    key={id}
                    onPress={() => toggleStore(id)}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: spacing[3],
                      paddingVertical: spacing[2],
                    }}
                  >
                    <ThemedText style={{ fontSize: 20, width: 28 }}>
                      {icon}
                    </ThemedText>
                    <ThemedText variant="body" style={{ flex: 1 }}>
                      {name}
                    </ThemedText>
                    <Switch
                      value={enabledStores.has(id)}
                      onValueChange={() => toggleStore(id)}
                      trackColor={{
                        false: colors.borderLight,
                        true: colors.accentLight,
                      }}
                      thumbColor={
                        enabledStores.has(id) ? colors.accent : colors.border
                      }
                    />
                  </Pressable>
                ))}
              </View>
            </View>
          </Card>
        </Animated.View>

        {/* ── Payment note ── */}
        <Card variant="flat" padding="sm">
          <ThemedText variant="caption" center>
            💳 You can add a payment method in Settings → Shopping after setup.
            No charges without your confirmation first.
          </ThemedText>
        </Card>

        {/* ── Finish CTA ── */}
        <Button
          label={isSaving ? "Setting things up..." : "Enter Amifée ✨"}
          onPress={handleFinish}
          loading={isSaving}
          disabled={isSaving}
          fullWidth
          size="lg"
          style={{ marginTop: spacing[2] }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
