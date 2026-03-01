import React from "react";
import { Text, TextProps, StyleSheet } from "react-native";
import { useTheme } from "@/hooks/useTheme";

type Variant =
  | "display"         // large heading, display font
  | "h1"              // section heading
  | "h2"
  | "h3"
  | "body"            // default body
  | "bodySmall"       // small body
  | "caption"         // very small
  | "label"           // uppercase label
  | "button"          // button label
  | "chat"            // chat message body
  | "tag";            // pill/tag text

interface ThemedTextProps extends TextProps {
  variant?: Variant;
  color?: string;
  bold?: boolean;
  italic?: boolean;
  center?: boolean;
  muted?: boolean;
}

export function ThemedText({
  variant = "body",
  color,
  bold,
  italic,
  center,
  muted,
  style,
  ...props
}: ThemedTextProps) {
  const theme = useTheme();
  const { colors, typography } = theme;

  const variantStyle = getVariantStyle(variant, theme);

  const resolvedColor = color
    ? color
    : muted
    ? colors.textSecondary
    : colors.textPrimary;

  return (
    <Text
      style={[
        variantStyle,
        { color: resolvedColor },
        bold && { fontWeight: typography.weight.bold },
        italic && { fontStyle: "italic" },
        center && { textAlign: "center" },
        style,
      ]}
      {...props}
    />
  );
}

function getVariantStyle(variant: Variant, theme: ReturnType<typeof useTheme>) {
  const { typography, colors } = theme;

  switch (variant) {
    case "display":
      return {
        fontFamily: typography.displayFontItalic ?? typography.displayFont,
        fontSize: typography.size["3xl"],
        lineHeight: typography.size["3xl"] * typography.lineHeight.tight,
        color: colors.textPrimary,
        letterSpacing: typography.tracking.tight,
      };
    case "h1":
      return {
        fontFamily: typography.displayFont,
        fontSize: typography.size["2xl"],
        lineHeight: typography.size["2xl"] * typography.lineHeight.tight,
        fontWeight: typography.weight.bold,
        color: colors.textPrimary,
        letterSpacing: typography.tracking.tight,
      };
    case "h2":
      return {
        fontFamily: typography.displayFont,
        fontSize: typography.size.xl,
        lineHeight: typography.size.xl * typography.lineHeight.normal,
        fontWeight: typography.weight.semibold,
        color: colors.textPrimary,
      };
    case "h3":
      return {
        fontFamily: typography.bodyFont,
        fontSize: typography.size.lg,
        lineHeight: typography.size.lg * typography.lineHeight.normal,
        fontWeight: typography.weight.semibold,
        color: colors.textPrimary,
      };
    case "body":
      return {
        fontFamily: typography.bodyFont,
        fontSize: typography.size.base,
        lineHeight: typography.size.base * typography.lineHeight.normal,
        color: colors.textPrimary,
      };
    case "bodySmall":
      return {
        fontFamily: typography.bodyFont,
        fontSize: typography.size.sm,
        lineHeight: typography.size.sm * typography.lineHeight.normal,
        color: colors.textSecondary,
      };
    case "caption":
      return {
        fontFamily: typography.bodyFont,
        fontSize: typography.size.xs,
        lineHeight: typography.size.xs * typography.lineHeight.normal,
        color: colors.textTertiary,
      };
    case "label":
      return {
        fontFamily: typography.bodyFont,
        fontSize: typography.size.xs,
        lineHeight: typography.size.xs * typography.lineHeight.normal,
        fontWeight: typography.weight.semibold,
        letterSpacing: typography.tracking.wider,
        textTransform: "uppercase" as const,
        color: colors.textSecondary,
      };
    case "button":
      return {
        fontFamily: typography.bodyFont,
        fontSize: typography.size.base,
        fontWeight: typography.weight.semibold,
        letterSpacing: typography.tracking.wide,
        color: colors.buttonPrimaryText,
      };
    case "chat":
      return {
        fontFamily: typography.bodyFont,
        fontSize: typography.size.base,
        lineHeight: typography.size.base * typography.lineHeight.relaxed,
        color: colors.textPrimary,
      };
    case "tag":
      return {
        fontFamily: typography.bodyFont,
        fontSize: typography.size.xs,
        fontWeight: typography.weight.medium,
        color: colors.textSecondary,
      };
  }
}
