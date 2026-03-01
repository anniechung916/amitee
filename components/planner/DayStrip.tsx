/**
 * DayStrip — horizontal scrollable 7-day selector.
 * Shows: day letter, date number, wear indicator dot.
 */
import React from "react";
import { View, ScrollView, Pressable } from "react-native";
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from "react-native-reanimated";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ui/ThemedText";
import type { DailyPlan } from "@/store/plannerStore";

const DAY_LETTERS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

interface DayStripProps {
  selectedDate: string; // YYYY-MM-DD
  plans: Record<string, DailyPlan>;
  onSelectDate: (date: string) => void;
}

function formatDate(d: Date): string {
  return d.toISOString().split("T")[0];
}

function buildDays(): Date[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days: Date[] = [];
  // Past 2 days + today + future 4 = 7 days
  for (let i = -2; i <= 4; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    days.push(d);
  }
  return days;
}

export function DayStrip({ selectedDate, plans, onSelectDate }: DayStripProps) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;
  const days = buildDays();
  const todayStr = formatDate(new Date());

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{
        paddingHorizontal: spacing[5],
        gap: spacing[2],
        paddingVertical: spacing[1],
      }}
    >
      {days.map((day) => {
        const dateStr = formatDate(day);
        const isSelected = dateStr === selectedDate;
        const isToday = dateStr === todayStr;
        const plan = plans[dateStr];
        const hasOutfit = !!plan;
        const worn = plan?.worn ?? false;

        return (
          <DayCell
            key={dateStr}
            dayLetter={DAY_LETTERS[day.getDay()]}
            dayNum={day.getDate()}
            isSelected={isSelected}
            isToday={isToday}
            hasOutfit={hasOutfit}
            worn={worn}
            onPress={() => onSelectDate(dateStr)}
          />
        );
      })}
    </ScrollView>
  );
}

function DayCell({
  dayLetter,
  dayNum,
  isSelected,
  isToday,
  hasOutfit,
  worn,
  onPress,
}: {
  dayLetter: string;
  dayNum: number;
  isSelected: boolean;
  isToday: boolean;
  hasOutfit: boolean;
  worn: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={animStyle}>
      <Pressable
        onPress={onPress}
        onPressIn={() => { scale.value = withSpring(0.9, { damping: 15, stiffness: 300 }); }}
        onPressOut={() => { scale.value = withSpring(1, { damping: 15, stiffness: 300 }); }}
        style={{
          width: 48,
          paddingVertical: spacing[2],
          borderRadius: borderRadius.lg,
          alignItems: "center",
          gap: spacing[1],
          backgroundColor: isSelected ? colors.accent : isToday ? colors.accentLight : "transparent",
          borderWidth: isToday && !isSelected ? 1.5 : 0,
          borderColor: colors.accent,
        }}
      >
        {/* Day letter */}
        <ThemedText
          style={{
            fontSize: 11,
            fontWeight: "600",
            color: isSelected
              ? colors.buttonPrimaryText
              : isToday
              ? colors.accent
              : colors.textTertiary,
            textTransform: "uppercase",
          }}
        >
          {dayLetter}
        </ThemedText>

        {/* Day number */}
        <ThemedText
          style={{
            fontSize: 17,
            fontWeight: isSelected || isToday ? "700" : "400",
            color: isSelected
              ? colors.buttonPrimaryText
              : colors.textPrimary,
            fontFamily: theme.typography.displayFont,
          }}
        >
          {dayNum}
        </ThemedText>

        {/* Outfit indicator dot */}
        <View
          style={{
            width: 5,
            height: 5,
            borderRadius: 5,
            backgroundColor: worn
              ? colors.success
              : hasOutfit
              ? isSelected
                ? colors.buttonPrimaryText
                : colors.accent
              : "transparent",
          }}
        />
      </Pressable>
    </Animated.View>
  );
}
