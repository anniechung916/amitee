/**
 * Animal Crossing–style item card for the closet grid.
 * Shows: cartoon image (or original), name, category icon, color swatches.
 */
import React from "react";
import { View, Pressable, ViewStyle } from "react-native";
import { Image } from "expo-image";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ui/ThemedText";
import { WardrobeItem } from "@/store/closetStore";

const CATEGORY_ICONS: Record<string, string> = {
  tops: "👕",
  bottoms: "👖",
  dresses: "👗",
  outerwear: "🧥",
  shoes: "👟",
  accessories: "🎀",
  bags: "👜",
  activewear: "🏃",
  swimwear: "👙",
  sleepwear: "😴",
  underwear: "🩲",
  jewelry: "💍",
};

const FORMALITY_BADGE: Record<string, string> = {
  casual: "",
  "smart-casual": "✨",
  formal: "👑",
};

interface CartoonItemCardProps {
  item: WardrobeItem;
  onPress: () => void;
  style?: ViewStyle;
  size?: "sm" | "md" | "lg";
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function CartoonItemCard({
  item,
  onPress,
  style,
  size = "md",
}: CartoonItemCardProps) {
  const theme = useTheme();
  const { colors, borderRadius, spacing } = theme;
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const cardSize = { sm: 100, md: 120, lg: 160 }[size];
  const displayImage = item.cartoonPhotoUrl ?? item.originalPhotoUrl;
  const categoryIcon = CATEGORY_ICONS[item.category] ?? "👗";
  const formalityBadge = FORMALITY_BADGE[item.formality] ?? "";

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={() => {
        scale.value = withSpring(0.94, { damping: 15, stiffness: 300 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 15, stiffness: 300 });
      }}
      style={[animStyle, { width: cardSize }, style]}
    >
      {/* Card body */}
      <View
        style={{
          backgroundColor: colors.cartoonCardBg,
          borderRadius: borderRadius.cartoonCard,
          borderWidth: 2,
          borderColor: colors.cartoonCardBorder,
          overflow: "hidden",
          ...(theme.shadows.cartoon as object),
        }}
      >
        {/* Image area */}
        <View
          style={{
            width: "100%",
            aspectRatio: 1,
            backgroundColor: colors.backgroundSecondary,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {displayImage && !displayImage.startsWith("data:") ? (
            <Image
              source={{ uri: displayImage }}
              style={{ width: "100%", height: "100%" }}
              contentFit="cover"
              transition={200}
            />
          ) : (
            <ThemedText style={{ fontSize: cardSize * 0.4 }}>
              {categoryIcon}
            </ThemedText>
          )}

          {/* Category badge — top left */}
          <View
            style={{
              position: "absolute",
              top: 4,
              left: 4,
              backgroundColor: "rgba(255,255,255,0.9)",
              borderRadius: borderRadius.md,
              width: 22,
              height: 22,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ThemedText style={{ fontSize: 12 }}>{categoryIcon}</ThemedText>
          </View>

          {/* Formality badge — top right */}
          {formalityBadge && (
            <View
              style={{
                position: "absolute",
                top: 4,
                right: 4,
              }}
            >
              <ThemedText style={{ fontSize: 12 }}>{formalityBadge}</ThemedText>
            </View>
          )}
        </View>

        {/* Footer */}
        <View
          style={{
            padding: spacing[2],
            gap: spacing[1],
            backgroundColor: colors.cartoonCardBg,
          }}
        >
          <ThemedText
            variant="tag"
            numberOfLines={1}
            style={{
              fontWeight: "600",
              color: colors.textPrimary,
              fontSize: 11,
            }}
          >
            {item.name}
          </ThemedText>

          {/* Color swatches */}
          {item.colors.length > 0 && (
            <View style={{ flexDirection: "row", gap: 3 }}>
              {item.colors.slice(0, 4).map((color, i) => (
                <ColorSwatch key={i} colorName={color} size={8} />
              ))}
            </View>
          )}
        </View>
      </View>
    </AnimatedPressable>
  );
}

/** Maps color name → approximate hex for display. */
function ColorSwatch({ colorName, size }: { colorName: string; size: number }) {
  const theme = useTheme();
  const hex = COLOR_MAP[colorName.toLowerCase()] ?? theme.colors.border;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size,
        backgroundColor: hex,
        borderWidth: 0.5,
        borderColor: "rgba(0,0,0,0.15)",
      }}
    />
  );
}

const COLOR_MAP: Record<string, string> = {
  black: "#1a1a1a",
  white: "#ffffff",
  red: "#e74c3c",
  pink: "#FFB6C1",
  "hot pink": "#FF69B4",
  rose: "#E91E63",
  coral: "#FF6B6B",
  orange: "#FF9800",
  yellow: "#FFD700",
  green: "#4CAF50",
  sage: "#8FBC8F",
  olive: "#808000",
  blue: "#2196F3",
  navy: "#001F5B",
  purple: "#9C27B0",
  lavender: "#E6E6FA",
  lilac: "#C8A2C8",
  beige: "#F5DEB3",
  cream: "#FFFDD0",
  tan: "#D2B48C",
  brown: "#795548",
  grey: "#9E9E9E",
  gray: "#9E9E9E",
  silver: "#C0C0C0",
  gold: "#FFD700",
  nude: "#F2D9C9",
  khaki: "#C3B091",
  "light blue": "#ADD8E6",
  mint: "#98FF98",
  teal: "#008080",
};
