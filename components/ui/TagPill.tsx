import React from "react";
import { Pressable, View } from "react-native";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "./ThemedText";

interface TagPillProps {
  label: string;
  removable?: boolean;
  onRemove?: () => void;
  onPress?: () => void;
  selected?: boolean;
  variant?: "default" | "accent" | "muted";
  size?: "sm" | "md";
}

export function TagPill({
  label,
  removable,
  onRemove,
  onPress,
  selected,
  variant = "default",
  size = "sm",
}: TagPillProps) {
  const theme = useTheme();
  const { colors, borderRadius, spacing } = theme;

  const bg = {
    default: selected ? colors.accent : colors.backgroundSecondary,
    accent: colors.accentLight,
    muted: colors.backgroundTertiary,
  }[variant];

  const textColor = {
    default: selected ? colors.buttonPrimaryText : colors.textSecondary,
    accent: colors.accentDark,
    muted: colors.textTertiary,
  }[variant];

  const px = size === "sm" ? spacing[3] : spacing[4];
  const py = size === "sm" ? spacing[1] : spacing[2];
  const fontSize = size === "sm" ? 12 : 13;

  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: bg,
        paddingHorizontal: px,
        paddingVertical: py,
        borderRadius: borderRadius.full,
        gap: spacing[1],
        borderWidth: selected ? 0 : 1,
        borderColor: colors.border,
      }}
    >
      <ThemedText
        style={{
          fontSize,
          color: textColor,
          fontFamily: theme.typography.bodyFont,
          fontWeight: "500",
        }}
      >
        {label}
      </ThemedText>
      {removable && onRemove && (
        <Pressable
          onPress={onRemove}
          hitSlop={6}
          style={{
            width: 14,
            height: 14,
            borderRadius: borderRadius.full,
            backgroundColor: "rgba(0,0,0,0.15)",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ThemedText
            style={{ fontSize: 9, color: textColor, lineHeight: 12 }}
          >
            ✕
          </ThemedText>
        </Pressable>
      )}
    </Pressable>
  );
}
