import React, { useState } from "react";
import {
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
  Pressable,
} from "react-native";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "./ThemedText";

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  onRightIconPress?: () => void;
  containerStyle?: ViewStyle;
}

export function Input({
  label,
  error,
  hint,
  leftIcon,
  rightIcon,
  onRightIconPress,
  containerStyle,
  style,
  ...props
}: InputProps) {
  const theme = useTheme();
  const { colors, typography, borderRadius, spacing } = theme;
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? colors.error
    : focused
    ? colors.accent
    : colors.inputBorder;

  return (
    <View style={[{ gap: spacing[1] }, containerStyle]}>
      {label && (
        <ThemedText variant="label" style={{ marginBottom: spacing[1] }}>
          {label}
        </ThemedText>
      )}

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: colors.inputBackground,
          borderWidth: 1.5,
          borderColor,
          borderRadius: borderRadius.lg,
          paddingHorizontal: spacing[4],
          height: 52,
          gap: spacing[2],
        }}
      >
        {leftIcon}
        <TextInput
          style={[
            {
              flex: 1,
              fontFamily: typography.bodyFont,
              fontSize: typography.size.base,
              color: colors.textPrimary,
            },
            style,
          ]}
          placeholderTextColor={colors.inputPlaceholder}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...props}
        />
        {rightIcon && (
          <Pressable onPress={onRightIconPress}>{rightIcon}</Pressable>
        )}
      </View>

      {error && (
        <ThemedText variant="caption" color={colors.error}>
          {error}
        </ThemedText>
      )}
      {hint && !error && (
        <ThemedText variant="caption">{hint}</ThemedText>
      )}
    </View>
  );
}
