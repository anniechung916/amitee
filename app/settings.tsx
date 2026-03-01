/**
 * Settings Screen — theme, shopping autonomy per category, budget, stores, socials, payments
 */
import React from "react";
import { View, ScrollView, Pressable, Switch } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useTheme } from "@/hooks/useTheme";
import { useThemeContext } from "@/context/ThemeContext";
import { useUser } from "@/context/UserContext";
import { ThemedText } from "@/components/ui/ThemedText";
import { Card } from "@/components/ui/Card";
import { ThemeDivider } from "@/components/decorative/BowDivider";

interface SettingRowProps {
  icon: string;
  label: string;
  value?: string;
  onPress?: () => void;
  rightElement?: React.ReactNode;
}

function SettingRow({ icon, label, value, onPress, rightElement }: SettingRowProps) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;

  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: spacing[3],
        paddingVertical: spacing[3],
        paddingHorizontal: spacing[4],
        borderRadius: borderRadius.lg,
        backgroundColor: "transparent",
      }}
    >
      <ThemedText style={{ fontSize: 20, width: 28 }}>{icon}</ThemedText>
      <ThemedText variant="body" style={{ flex: 1 }}>
        {label}
      </ThemedText>
      {value && (
        <ThemedText variant="bodySmall" muted>
          {value}
        </ThemedText>
      )}
      {rightElement}
      {onPress && !rightElement && (
        <ThemedText variant="body" muted>
          ›
        </ThemedText>
      )}
    </Pressable>
  );
}

export default function SettingsScreen() {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const { themeName, setTheme } = useThemeContext();
  const { profile } = useUser();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{ padding: spacing[6], gap: spacing[5] }}
      >
        {/* Theme */}
        <Card variant="cartoon" padding="sm">
          <ThemedText variant="label" style={{ paddingHorizontal: spacing[4], paddingVertical: spacing[2] }}>
            Appearance
          </ThemedText>
          <SettingRow
            icon="🎀"
            label="Coquette Theme"
            rightElement={
              <Switch
                value={themeName === "coquette"}
                onValueChange={(v) => setTheme(v ? "coquette" : "y2k")}
                trackColor={{ false: colors.borderLight, true: colors.accentLight }}
                thumbColor={themeName === "coquette" ? colors.accent : colors.border}
              />
            }
          />
          <SettingRow
            icon="✨"
            label="Y2K Theme"
            rightElement={
              <Switch
                value={themeName === "y2k"}
                onValueChange={(v) => setTheme(v ? "y2k" : "coquette")}
                trackColor={{ false: colors.borderLight, true: colors.accentLight }}
                thumbColor={themeName === "y2k" ? colors.accent : colors.border}
              />
            }
          />
        </Card>

        <ThemeDivider />

        {/* Shopping */}
        <Card variant="cartoon" padding="sm">
          <ThemedText variant="label" style={{ paddingHorizontal: spacing[4], paddingVertical: spacing[2] }}>
            Shopping
          </ThemedText>
          <SettingRow icon="🏪" label="Enabled Stores" onPress={() => {}} />
          <SettingRow icon="🤖" label="Purchase Autonomy" onPress={() => {}} />
          <SettingRow
            icon="💰"
            label="Monthly Budget"
            value={
              profile.shoppingSettings?.monthlyBudgetCap
                ? `$${(profile.shoppingSettings.monthlyBudgetCap / 100).toFixed(0)}`
                : "Not set"
            }
            onPress={() => {}}
          />
          <SettingRow icon="💳" label="Payment Method" onPress={() => {}} />
          <SettingRow icon="📦" label="Shipping Address" onPress={() => {}} />
        </Card>

        {/* Social */}
        <Card variant="cartoon" padding="sm">
          <ThemedText variant="label" style={{ paddingHorizontal: spacing[4], paddingVertical: spacing[2] }}>
            Social Accounts
          </ThemedText>
          <SettingRow
            icon="📸"
            label="Instagram"
            value={
              profile.connectedSocials.find((s) => s.platform === "instagram")
                ?.username
                ? `@${profile.connectedSocials.find((s) => s.platform === "instagram")?.username}`
                : "Not connected"
            }
            onPress={() => {}}
          />
          <SettingRow
            icon="🎵"
            label="TikTok"
            value={
              profile.connectedSocials.find((s) => s.platform === "tiktok")
                ?.username
                ? `@${profile.connectedSocials.find((s) => s.platform === "tiktok")?.username}`
                : "Not connected"
            }
            onPress={() => {}}
          />
          <SettingRow icon="📌" label="Pinterest" value="Not connected" onPress={() => {}} />
          <SettingRow icon="🐦" label="Twitter / X" value="Not connected" onPress={() => {}} />
        </Card>

        {/* Body */}
        <Card variant="cartoon" padding="sm">
          <ThemedText variant="label" style={{ paddingHorizontal: spacing[4], paddingVertical: spacing[2] }}>
            Body Model
          </ThemedText>
          <SettingRow
            icon="📏"
            label="Measurements"
            value={profile.measurements ? "Saved" : "Not set"}
            onPress={() => {}}
          />
          <SettingRow icon="🪞" label="AI Body Model ID" value={profile.measurements?.nanaBananaModelId ? "Active" : "Not created"} />
        </Card>

        {/* Account */}
        <Card variant="flat" padding="sm">
          <ThemedText variant="label" style={{ paddingHorizontal: spacing[4], paddingVertical: spacing[2] }}>
            Account
          </ThemedText>
          <SettingRow icon="🔒" label="Privacy & Data" onPress={() => {}} />
          <SettingRow icon="📋" label="Purchase History" onPress={() => {}} />
          <SettingRow
            icon="↩️"
            label="Redo Onboarding"
            onPress={() => router.replace("/onboarding")}
          />
        </Card>

        <ThemedText variant="caption" center muted>
          Amifée v1.0.0 • Made with 🎀
        </ThemedText>
      </ScrollView>
    </SafeAreaView>
  );
}
