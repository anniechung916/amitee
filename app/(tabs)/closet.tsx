/**
 * Closet Tab — cartoon grid of wardrobe items with FilterBar + FAB.
 * Local-first via Zustand; syncs from backend on mount.
 */
import React, { useEffect, useCallback, useState } from "react";
import {
  View,
  FlatList,
  Pressable,
  Dimensions,
  TextInput,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  FadeIn,
} from "react-native-reanimated";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ui/ThemedText";
import { Button } from "@/components/ui/Button";
import { CartoonItemCard } from "@/components/closet/CartoonItemCard";
import { FilterBar } from "@/components/closet/FilterBar";
import { useClosetStore } from "@/store/closetStore";

const { width } = Dimensions.get("window");
const COLUMN_COUNT = 3;
const H_PADDING = 16;
const GAP = 8;
const ITEM_SIZE =
  (width - H_PADDING * 2 - GAP * (COLUMN_COUNT - 1)) / COLUMN_COUNT;

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3001";

export default function ClosetScreen() {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;

  const {
    isLoaded,
    filter,
    setFilter,
    getFilteredItems,
    loadFromStorage,
    addItem,
    setWardrobeSnapshot,
  } = useClosetStore();

  const [refreshing, setRefreshing] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  // FAB scale animation
  const fabScale = useSharedValue(1);
  const fabStyle = useAnimatedStyle(() => ({
    transform: [{ scale: fabScale.value }],
  }));

  // Load local items on mount
  useEffect(() => {
    loadFromStorage();
  }, []);

  // Sync from backend
  const syncFromBackend = useCallback(async () => {
    try {
      const [itemsRes, snapshotRes] = await Promise.all([
        fetch(`${API_URL}/api/wardrobe/items`),
        fetch(`${API_URL}/api/wardrobe/snapshot`),
      ]);

      if (itemsRes.ok) {
        const { items } = await itemsRes.json();
        // Add any items not already in local store
        const store = useClosetStore.getState();
        const localIds = new Set(store.items.map((i) => i.id));
        for (const item of items ?? []) {
          if (!localIds.has(item.id)) {
            await store.addItem(item);
          }
        }
      }

      if (snapshotRes.ok) {
        const { snapshot } = await snapshotRes.json();
        if (snapshot) setWardrobeSnapshot(snapshot);
      }
    } catch {
      // offline — local data still works
    }
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await syncFromBackend();
    setRefreshing(false);
  }, [syncFromBackend]);

  useEffect(() => {
    if (isLoaded) {
      syncFromBackend();
    }
  }, [isLoaded]);

  const items = getFilteredItems();
  const totalItems = useClosetStore((s) => s.items.length);

  // ── Render ─────────────────────────────────────────────────

  const renderItem = useCallback(
    ({ item, index }: { item: any; index: number }) => (
      <Animated.View entering={FadeIn.delay(index * 30).duration(250)}>
        <CartoonItemCard
          item={item}
          size="md"
          style={{ width: ITEM_SIZE }}
          onPress={() => router.push(`/item/${item.id}`)}
        />
      </Animated.View>
    ),
    []
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      {/* ── Header ── */}
      <View
        style={{
          paddingHorizontal: H_PADDING,
          paddingTop: spacing[4],
          paddingBottom: spacing[2],
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <View>
          <ThemedText variant="display" style={{ fontSize: 26 }}>
            My Closet {theme.decorative.sparkleEmoji}
          </ThemedText>
          <ThemedText variant="caption" muted>
            {totalItems} item{totalItems !== 1 ? "s" : ""}
          </ThemedText>
        </View>
        <Pressable
          onPress={() => setShowSearch((v) => !v)}
          style={{
            width: 36,
            height: 36,
            borderRadius: borderRadius.full,
            backgroundColor: showSearch ? colors.accentMuted : colors.surface,
            borderWidth: 1,
            borderColor: showSearch ? colors.accent : colors.border,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ThemedText style={{ fontSize: 16 }}>🔍</ThemedText>
        </Pressable>
      </View>

      {/* ── Search bar (collapsible) ── */}
      {showSearch && (
        <Animated.View
          entering={FadeIn.duration(200)}
          style={{ paddingHorizontal: H_PADDING, paddingBottom: spacing[2] }}
        >
          <TextInput
            value={filter.searchQuery}
            onChangeText={(q) => setFilter({ searchQuery: q })}
            placeholder="Search by name, color, tag..."
            placeholderTextColor={colors.inputPlaceholder}
            autoFocus
            style={{
              backgroundColor: colors.inputBackground,
              borderWidth: 1,
              borderColor: colors.inputBorder,
              borderRadius: borderRadius.full,
              paddingHorizontal: spacing[4],
              paddingVertical: spacing[2],
              color: colors.textPrimary,
              fontFamily: theme.typography.bodyFont,
              fontSize: 14,
            }}
          />
        </Animated.View>
      )}

      {/* ── Filter bar ── */}
      <FilterBar
        filter={filter}
        onFilterChange={setFilter}
        itemCount={items.length}
      />

      {/* ── Grid ── */}
      {items.length === 0 ? (
        <EmptyState onAdd={() => router.push("/add-item")} />
      ) : (
        <FlatList
          data={items}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          numColumns={COLUMN_COUNT}
          contentContainerStyle={{
            paddingHorizontal: H_PADDING,
            paddingTop: spacing[3],
            paddingBottom: 100,
            gap: GAP,
          }}
          columnWrapperStyle={{ gap: GAP }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accent}
            />
          }
          initialNumToRender={12}
          maxToRenderPerBatch={12}
          windowSize={5}
        />
      )}

      {/* ── FAB ── */}
      <Animated.View
        style={[
          fabStyle,
          {
            position: "absolute",
            bottom: spacing[8],
            right: spacing[5],
          },
        ]}
      >
        <Pressable
          onPress={() => router.push("/add-item")}
          onPressIn={() => {
            fabScale.value = withSpring(0.9, { damping: 15, stiffness: 300 });
          }}
          onPressOut={() => {
            fabScale.value = withSpring(1, { damping: 15, stiffness: 300 });
          }}
          style={{
            width: 60,
            height: 60,
            borderRadius: borderRadius.full,
            backgroundColor: colors.accent,
            alignItems: "center",
            justifyContent: "center",
            ...(theme.shadows.lg as object),
          }}
        >
          <ThemedText style={{ fontSize: 30, color: colors.buttonPrimaryText, lineHeight: 34 }}>
            +
          </ThemedText>
        </Pressable>
      </Animated.View>
    </SafeAreaView>
  );
}

// ── Empty state ───────────────────────────────────────────────

function EmptyState({ onAdd }: { onAdd: () => void }) {
  const theme = useTheme();
  const { colors, spacing } = theme;

  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        padding: spacing[6],
        gap: spacing[5],
      }}
    >
      <ThemedText style={{ fontSize: 72 }}>
        {theme.decorative.sparkleEmoji}
      </ThemedText>
      <View style={{ gap: spacing[2], alignItems: "center" }}>
        <ThemedText variant="h2" center>
          Your closet awaits
        </ThemedText>
        <ThemedText variant="body" muted center style={{ maxWidth: 260 }}>
          Add your first item and Colette will auto-tag everything for you!
        </ThemedText>
      </View>
      <Button label="Add First Item +" size="lg" onPress={onAdd} />
    </View>
  );
}
