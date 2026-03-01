import React from "react";
import { View, ViewProps, ViewStyle } from "react-native";
import { useTheme } from "@/hooks/useTheme";

interface CardProps extends ViewProps {
  variant?: "default" | "elevated" | "cartoon" | "flat";
  padding?: "none" | "sm" | "md" | "lg";
  style?: ViewStyle;
}

export function Card({
  variant = "default",
  padding = "md",
  style,
  children,
  ...props
}: CardProps) {
  const theme = useTheme();
  const { colors, borderRadius, shadows, spacing } = theme;

  const paddingValue = {
    none: 0,
    sm: spacing[3],
    md: spacing[4],
    lg: spacing[6],
  }[padding];

  const variantStyle: ViewStyle = {
    default: {
      backgroundColor: colors.cardBackground,
      borderRadius: borderRadius.xl,
      ...(shadows.md as ViewStyle),
    },
    elevated: {
      backgroundColor: colors.surfaceElevated,
      borderRadius: borderRadius.xl,
      ...(shadows.lg as ViewStyle),
    },
    cartoon: {
      backgroundColor: colors.cartoonCardBg,
      borderRadius: borderRadius.cartoonCard,
      borderWidth: 2,
      borderColor: colors.cartoonCardBorder,
      ...(shadows.cartoon as ViewStyle),
    },
    flat: {
      backgroundColor: colors.surface,
      borderRadius: borderRadius.lg,
      borderWidth: 1,
      borderColor: colors.border,
    },
  }[variant];

  return (
    <View
      style={[variantStyle, { padding: paddingValue }, style]}
      {...props}
    >
      {children}
    </View>
  );
}
