import React from "react";
import { View } from "react-native";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ui/ThemedText";
import { ProgressDots } from "@/components/ui/ProgressDots";
import { ThemeDivider } from "@/components/decorative/BowDivider";

interface StepHeaderProps {
  step: number;       // 0-indexed
  total: number;
  title: string;
  subtitle?: string;
  emoji?: string;
}

export function StepHeader({ step, total, title, subtitle, emoji }: StepHeaderProps) {
  const theme = useTheme();
  const { colors, spacing } = theme;

  return (
    <View style={{ gap: spacing[4], paddingBottom: spacing[2] }}>
      <ProgressDots total={total} current={step} />

      <View style={{ gap: spacing[2], alignItems: "center" }}>
        {emoji && (
          <ThemedText
            variant="display"
            style={{ fontSize: 48, lineHeight: 56 }}
          >
            {emoji}
          </ThemedText>
        )}
        <ThemedText variant="h1" center>
          {title}
        </ThemedText>
        {subtitle && (
          <ThemedText variant="body" muted center style={{ maxWidth: 300 }}>
            {subtitle}
          </ThemedText>
        )}
      </View>

      <ThemeDivider />
    </View>
  );
}
