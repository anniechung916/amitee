import React from "react";
import { View } from "react-native";
import Svg, { Path, Circle, Ellipse, Line } from "react-native-svg";
import { useTheme } from "@/hooks/useTheme";

interface BowDividerProps {
  color?: string;
  size?: number;
  showLine?: boolean;
}

/** Coquette-style bow SVG divider */
export function BowDivider({ color, size = 40, showLine = true }: BowDividerProps) {
  const theme = useTheme();
  const bowColor = color ?? theme.colors.accent;
  const lineColor = theme.colors.borderLight;

  return (
    <View style={{ alignItems: "center", flexDirection: "row", gap: 8 }}>
      {showLine && (
        <View
          style={{
            flex: 1,
            height: 1,
            backgroundColor: lineColor,
          }}
        />
      )}
      <Svg width={size} height={size * 0.6} viewBox="0 0 60 36">
        {/* Left bow wing */}
        <Path
          d="M8,18 C4,10 2,4 10,6 C16,8 22,14 30,18 C22,22 16,28 10,30 C2,32 4,26 8,18Z"
          fill={bowColor}
          opacity={0.85}
        />
        {/* Right bow wing */}
        <Path
          d="M52,18 C56,10 58,4 50,6 C44,8 38,14 30,18 C38,22 44,28 50,30 C58,32 56,26 52,18Z"
          fill={bowColor}
          opacity={0.85}
        />
        {/* Center knot */}
        <Ellipse cx={30} cy={18} rx={5} ry={6} fill={bowColor} />
        {/* Bow tails */}
        <Path
          d="M28,22 C26,28 22,32 24,34 C26,36 30,32 30,24Z"
          fill={bowColor}
          opacity={0.7}
        />
        <Path
          d="M32,22 C34,28 38,32 36,34 C34,36 30,32 30,24Z"
          fill={bowColor}
          opacity={0.7}
        />
      </Svg>
      {showLine && (
        <View
          style={{
            flex: 1,
            height: 1,
            backgroundColor: lineColor,
          }}
        />
      )}
    </View>
  );
}

/** Y2K-style butterfly clip divider */
export function ButterflyDivider({ color, size = 40, showLine = true }: BowDividerProps) {
  const theme = useTheme();
  const wingColor = color ?? theme.colors.accent;
  const lineColor = theme.colors.divider;

  return (
    <View style={{ alignItems: "center", flexDirection: "row", gap: 8 }}>
      {showLine && (
        <View style={{ flex: 1, height: 1, backgroundColor: lineColor }} />
      )}
      <Svg width={size} height={size * 0.8} viewBox="0 0 50 40">
        {/* Upper left wing */}
        <Path
          d="M25,20 C22,14 14,8 8,10 C4,12 4,18 10,20 C16,22 22,20 25,20Z"
          fill={wingColor}
          opacity={0.9}
        />
        {/* Upper right wing */}
        <Path
          d="M25,20 C28,14 36,8 42,10 C46,12 46,18 40,20 C34,22 28,20 25,20Z"
          fill={wingColor}
          opacity={0.9}
        />
        {/* Lower left wing */}
        <Path
          d="M25,20 C20,24 12,28 10,26 C8,24 12,20 18,20 C22,20 24,20 25,20Z"
          fill={wingColor}
          opacity={0.7}
        />
        {/* Lower right wing */}
        <Path
          d="M25,20 C30,24 38,28 40,26 C42,24 38,20 32,20 C28,20 26,20 25,20Z"
          fill={wingColor}
          opacity={0.7}
        />
        {/* Body */}
        <Ellipse cx={25} cy={20} rx={2} ry={5} fill={wingColor} />
      </Svg>
      {showLine && (
        <View style={{ flex: 1, height: 1, backgroundColor: lineColor }} />
      )}
    </View>
  );
}

/** Renders the appropriate divider for the active theme */
export function ThemeDivider(props: BowDividerProps) {
  const theme = useTheme();
  return theme.name === "y2k" ? (
    <ButterflyDivider {...props} />
  ) : (
    <BowDivider {...props} />
  );
}
