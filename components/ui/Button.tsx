import React from "react";
import {
  Pressable,
  StyleSheet,
  View,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "./ThemedText";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
  fullWidth?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  disabled = false,
  loading = false,
  icon,
  iconPosition = "left",
  fullWidth = false,
  style,
  textStyle,
}: ButtonProps) {
  const theme = useTheme();
  const { colors, borderRadius, animation } = theme;
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.96, {
      damping: animation.spring.damping,
      stiffness: animation.spring.stiffness,
    });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, {
      damping: animation.spring.damping,
      stiffness: animation.spring.stiffness,
    });
  };

  const bgColor = {
    primary: disabled ? colors.buttonDisabled : colors.buttonPrimary,
    secondary: colors.buttonSecondary,
    ghost: "transparent",
    danger: disabled ? colors.buttonDisabled : colors.error,
  }[variant];

  const textColor = {
    primary: disabled ? colors.buttonDisabledText : colors.buttonPrimaryText,
    secondary: disabled ? colors.buttonDisabledText : colors.buttonSecondaryText,
    ghost: disabled ? colors.textTertiary : colors.accent,
    danger: disabled ? colors.buttonDisabledText : "#FFFFFF",
  }[variant];

  const borderColor = {
    primary: "transparent",
    secondary: colors.accent,
    ghost: "transparent",
    danger: "transparent",
  }[variant];

  const sizeStyle = {
    sm: { paddingVertical: 8, paddingHorizontal: 16, height: 36 },
    md: { paddingVertical: 12, paddingHorizontal: 24, height: 48 },
    lg: { paddingVertical: 16, paddingHorizontal: 32, height: 56 },
  }[size];

  const textSize = {
    sm: 13,
    md: 15,
    lg: 17,
  }[size];

  return (
    <AnimatedPressable
      onPress={disabled || loading ? undefined : onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        animatedStyle,
        {
          backgroundColor: bgColor,
          borderWidth: variant === "secondary" ? 1.5 : 0,
          borderColor,
          borderRadius: borderRadius.xl,
          ...sizeStyle,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          alignSelf: fullWidth ? "stretch" : "flex-start",
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <>
          {icon && iconPosition === "left" && icon}
          <ThemedText
            variant="button"
            style={[{ color: textColor, fontSize: textSize }, textStyle]}
          >
            {label}
          </ThemedText>
          {icon && iconPosition === "right" && icon}
        </>
      )}
    </AnimatedPressable>
  );
}
