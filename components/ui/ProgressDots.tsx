import React from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import { useTheme } from "@/hooks/useTheme";

interface ProgressDotsProps {
  total: number;
  current: number;
}

export function ProgressDots({ total, current }: ProgressDotsProps) {
  const theme = useTheme();
  const { colors, borderRadius, spacing } = theme;

  return (
    <View
      style={{
        flexDirection: "row",
        gap: spacing[2],
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {Array.from({ length: total }).map((_, i) => (
        <Dot
          key={i}
          active={i === current}
          completed={i < current}
          accentColor={colors.accent}
          inactiveColor={colors.accentLight}
          completedColor={colors.accentDark}
          borderRadius={borderRadius}
        />
      ))}
    </View>
  );
}

interface DotProps {
  active: boolean;
  completed: boolean;
  accentColor: string;
  inactiveColor: string;
  completedColor: string;
  borderRadius: { full: number };
}

function Dot({ active, completed, accentColor, inactiveColor, completedColor, borderRadius }: DotProps) {
  const animStyle = useAnimatedStyle(() => ({
    width: withSpring(active ? 24 : 8),
    opacity: withSpring(active || completed ? 1 : 0.4),
  }));

  return (
    <Animated.View
      style={[
        animStyle,
        {
          height: 8,
          borderRadius: borderRadius.full,
          backgroundColor: active
            ? accentColor
            : completed
            ? completedColor
            : inactiveColor,
        },
      ]}
    />
  );
}
