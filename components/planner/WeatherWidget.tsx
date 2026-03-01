/**
 * WeatherWidget — compact weather card for the planner screen.
 */
import React from "react";
import { View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ui/ThemedText";
import type { WeatherData } from "@/store/plannerStore";

interface WeatherWidgetProps {
  weather: WeatherData;
  compact?: boolean;
}

export function WeatherWidget({ weather, compact = false }: WeatherWidgetProps) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;

  if (compact) {
    return (
      <Animated.View
        entering={FadeIn.duration(300)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing[2],
          backgroundColor: colors.surface,
          borderRadius: borderRadius.full,
          paddingHorizontal: spacing[3],
          paddingVertical: spacing[1] + 2,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        <ThemedText style={{ fontSize: 16 }}>{weather.emoji}</ThemedText>
        <ThemedText
          style={{ fontSize: 13, color: colors.textSecondary, fontWeight: "600" }}
        >
          {weather.temp}°F
        </ThemedText>
        <ThemedText style={{ fontSize: 12, color: colors.textTertiary }}>
          {weather.condition}
        </ThemedText>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      entering={FadeIn.duration(400)}
      style={{
        backgroundColor: colors.surface,
        borderRadius: borderRadius.lg,
        borderWidth: 1.5,
        borderColor: colors.border,
        padding: spacing[4],
        gap: spacing[3],
      }}
    >
      {/* Main temp + condition */}
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ gap: 2 }}>
          <View style={{ flexDirection: "row", alignItems: "flex-end", gap: spacing[1] }}>
            <ThemedText
              style={{
                fontSize: 42,
                fontWeight: "700",
                color: colors.textPrimary,
                lineHeight: 46,
                fontFamily: theme.typography.displayFont,
              }}
            >
              {weather.temp}°
            </ThemedText>
            <ThemedText
              style={{ fontSize: 16, color: colors.textSecondary, paddingBottom: 6 }}
            >
              F
            </ThemedText>
          </View>
          <ThemedText
            style={{ fontSize: 14, color: colors.textSecondary, textTransform: "capitalize" }}
          >
            {weather.description}
          </ThemedText>
          {weather.cityName && (
            <ThemedText style={{ fontSize: 12, color: colors.textTertiary }}>
              📍 {weather.cityName}
            </ThemedText>
          )}
        </View>
        <ThemedText style={{ fontSize: 56 }}>{weather.emoji}</ThemedText>
      </View>

      {/* Detail row */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          paddingTop: spacing[2],
          borderTopWidth: 1,
          borderTopColor: colors.borderLight,
        }}
      >
        <WeatherDetail icon="🌡️" label="Feels like" value={`${weather.feelsLike}°F`} />
        <WeatherDetail icon="💧" label="Humidity" value={`${weather.humidity}%`} />
        <WeatherDetail icon="🌬️" label="Wind" value={`${weather.windSpeed} mph`} />
        <WeatherDetail
          icon="📊"
          label="Range"
          value={`${weather.tempMin}–${weather.tempMax}°`}
        />
      </View>

      {weather._stub && (
        <ThemedText style={{ fontSize: 10, color: colors.textTertiary, textAlign: "center" }}>
          Enable location for real weather
        </ThemedText>
      )}
    </Animated.View>
  );
}

function WeatherDetail({
  icon,
  label,
  value,
}: {
  icon: string;
  label: string;
  value: string;
}) {
  const theme = useTheme();
  const { colors } = theme;
  return (
    <View style={{ alignItems: "center", gap: 2 }}>
      <ThemedText style={{ fontSize: 14 }}>{icon}</ThemedText>
      <ThemedText style={{ fontSize: 12, fontWeight: "600", color: colors.textPrimary }}>
        {value}
      </ThemedText>
      <ThemedText style={{ fontSize: 10, color: colors.textTertiary }}>{label}</ThemedText>
    </View>
  );
}
