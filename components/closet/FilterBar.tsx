import React from "react";
import { ScrollView, Pressable, View } from "react-native";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ui/ThemedText";
import { FilterState } from "@/store/closetStore";
import { CLOTHING_CATEGORIES, ClothingCategory } from "@/constants/config";

const SEASON_FILTERS = ["all", "spring", "summer", "fall", "winter"] as const;
const FORMALITY_FILTERS = ["all", "casual", "smart-casual", "formal"] as const;
const CATEGORY_ICONS: Record<string, string> = {
  tops: "👕", bottoms: "👖", dresses: "👗", outerwear: "🧥",
  shoes: "👟", accessories: "🎀", bags: "👜", activewear: "🏃",
  swimwear: "👙", sleepwear: "😴", underwear: "🩲", jewelry: "💍",
};

interface FilterBarProps {
  filter: FilterState;
  onFilterChange: (f: Partial<FilterState>) => void;
  itemCount: number;
}

export function FilterBar({ filter, onFilterChange, itemCount }: FilterBarProps) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;

  return (
    <View style={{ gap: spacing[2] }}>
      {/* Category row */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: spacing[4],
          gap: spacing[2],
        }}
      >
        <FilterChip
          label="All"
          active={filter.category === "all"}
          onPress={() => onFilterChange({ category: "all" })}
        />
        {CLOTHING_CATEGORIES.map((cat) => (
          <FilterChip
            key={cat}
            label={`${CATEGORY_ICONS[cat] ?? ""} ${capitalize(cat)}`}
            active={filter.category === cat}
            onPress={() => onFilterChange({ category: cat })}
          />
        ))}
      </ScrollView>

      {/* Season + formality + item count row */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: spacing[4],
          gap: spacing[2],
          alignItems: "center",
        }}
      >
        <ThemedText variant="caption" style={{ marginRight: spacing[1] }}>
          {itemCount} item{itemCount !== 1 ? "s" : ""}
        </ThemedText>

        {SEASON_FILTERS.map((s) => (
          <FilterChip
            key={s}
            label={s === "all" ? "All seasons" : capitalize(s)}
            active={filter.season === s}
            onPress={() => onFilterChange({ season: s })}
            variant="secondary"
          />
        ))}

        <View
          style={{
            width: 1,
            height: 16,
            backgroundColor: colors.border,
            marginHorizontal: spacing[1],
          }}
        />

        {FORMALITY_FILTERS.map((f) => (
          <FilterChip
            key={f}
            label={f === "all" ? "Any formality" : capitalize(f)}
            active={filter.formality === f}
            onPress={() => onFilterChange({ formality: f })}
            variant="secondary"
          />
        ))}
      </ScrollView>
    </View>
  );
}

function FilterChip({
  label,
  active,
  onPress,
  variant = "primary",
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  variant?: "primary" | "secondary";
}) {
  const theme = useTheme();
  const { colors, borderRadius, spacing } = theme;
  const isPrimary = variant === "primary";

  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingHorizontal: spacing[3],
        paddingVertical: spacing[1] + 2,
        borderRadius: borderRadius.full,
        backgroundColor: active
          ? isPrimary
            ? colors.accent
            : colors.accentMuted
          : colors.surface,
        borderWidth: 1.5,
        borderColor: active
          ? isPrimary
            ? colors.accent
            : colors.accentMuted
          : colors.border,
      }}
    >
      <ThemedText
        style={{
          fontSize: 12,
          color: active
            ? isPrimary
              ? colors.buttonPrimaryText
              : theme.name === "y2k"
              ? colors.textOnAccent
              : colors.accentDark
            : colors.textSecondary,
          fontFamily: theme.typography.bodyFont,
          fontWeight: active ? "600" : "400",
        }}
      >
        {label}
      </ThemedText>
    </Pressable>
  );
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
