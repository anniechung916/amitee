/**
 * Shop Tab — Weekly trend picks, wardrobe gap analysis, purchase queue
 */
import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  ScrollView,
  Pressable,
  Alert,
  Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ui/ThemedText";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ThemeDivider } from "@/components/decorative/BowDivider";
import { useShopStore, ShopItem, WardrobeGap, QueueEntry } from "@/store/shopStore";
import { useClosetStore } from "@/store/closetStore";
import { useTrendStore } from "@/store/trendStore";
import { API_BASE_URL, AUTONOMY_LABELS, AUTONOMY_MODES, AutonomyMode } from "@/constants/config";

// ─── Tab switcher ────────────────────────────────────────────

type Tab = "picks" | "gaps" | "queue";

function TabBar({
  active,
  onSelect,
  queueCount,
}: {
  active: Tab;
  onSelect: (t: Tab) => void;
  queueCount: number;
}) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;

  const tabs: { id: Tab; label: string; emoji: string }[] = [
    { id: "picks", label: "Picks", emoji: "✨" },
    { id: "gaps", label: "Gaps", emoji: "🔍" },
    { id: "queue", label: `Queue${queueCount > 0 ? ` (${queueCount})` : ""}`, emoji: "🛒" },
  ];

  return (
    <View
      style={{
        flexDirection: "row",
        backgroundColor: colors.backgroundSecondary,
        borderRadius: borderRadius.xl,
        padding: 4,
        gap: 2,
      }}
    >
      {tabs.map((t) => (
        <Pressable
          key={t.id}
          onPress={() => onSelect(t.id)}
          style={{
            flex: 1,
            paddingVertical: spacing[2],
            alignItems: "center",
            borderRadius: borderRadius.lg,
            backgroundColor: active === t.id ? colors.surface : "transparent",
          }}
        >
          <ThemedText
            variant="bodySmall"
            style={{
              fontWeight: active === t.id ? "700" : "400",
              color: active === t.id ? colors.accent : colors.textMuted,
            }}
          >
            {t.emoji} {t.label}
          </ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

// ─── Shop item card ───────────────────────────────────────────

function ShopItemCard({
  item,
  inQueue,
  onAddToQueue,
}: {
  item: ShopItem;
  inQueue: boolean;
  onAddToQueue: (item: ShopItem) => void;
}) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;

  const categoryEmoji: Record<string, string> = {
    tops: "👚",
    bottoms: "👖",
    dresses: "👗",
    outerwear: "🧥",
    shoes: "👠",
    accessories: "🧣",
    bags: "👜",
    jewelry: "💍",
    default: "✨",
  };
  const emoji = categoryEmoji[item.category] ?? categoryEmoji.default;

  return (
    <Card variant="elevated" padding="md">
      <View style={{ gap: spacing[3] }}>
        {/* Header row */}
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: spacing[3] }}>
          {/* Category icon */}
          <View
            style={{
              width: 52,
              height: 52,
              borderRadius: borderRadius.lg,
              backgroundColor: colors.accentLight,
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <ThemedText style={{ fontSize: 26 }}>{emoji}</ThemedText>
          </View>

          <View style={{ flex: 1, gap: spacing[1] }}>
            <ThemedText variant="h3">{item.name}</ThemedText>
            <ThemedText variant="caption" muted>{item.brand} · {item.retailer}</ThemedText>
            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing[2] }}>
              <ThemedText variant="body" style={{ color: colors.accent, fontWeight: "700" }}>
                {item.priceFormatted}
              </ThemedText>
              {/* Match score */}
              <View
                style={{
                  backgroundColor: item.matchScore >= 85 ? colors.accent : colors.accentLight,
                  paddingHorizontal: spacing[2],
                  paddingVertical: 2,
                  borderRadius: borderRadius.full,
                }}
              >
                <ThemedText
                  variant="caption"
                  style={{
                    color: item.matchScore >= 85 ? colors.background : colors.accent,
                    fontWeight: "700",
                  }}
                >
                  {item.matchScore}% match
                </ThemedText>
              </View>
            </View>
          </View>
        </View>

        {/* Trend alignment pills */}
        {item.trendAlignment?.length > 0 && (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing[2] }}>
            {item.trendAlignment.map((t, i) => (
              <View
                key={i}
                style={{
                  backgroundColor: colors.backgroundSecondary,
                  paddingHorizontal: spacing[2],
                  paddingVertical: 2,
                  borderRadius: borderRadius.full,
                }}
              >
                <ThemedText variant="caption" muted>{t}</ThemedText>
              </View>
            ))}
          </View>
        )}

        {/* Reason */}
        <ThemedText variant="bodySmall" style={{ lineHeight: 18 }}>
          💡 {item.reason}
        </ThemedText>

        {/* Actions */}
        <View style={{ flexDirection: "row", gap: spacing[2] }}>
          <Button
            label={inQueue ? "In Queue ✓" : "Add to Queue"}
            size="sm"
            variant={inQueue ? "secondary" : "primary"}
            onPress={() => !inQueue && onAddToQueue(item)}
            style={{ flex: 1 }}
          />
          <Button
            label="View Item →"
            size="sm"
            variant="flat"
            onPress={() => Linking.openURL(item.url).catch(() => {})}
            style={{ flex: 1 }}
          />
        </View>
      </View>
    </Card>
  );
}

// ─── Gap card ─────────────────────────────────────────────────

function GapCard({ gap }: { gap: WardrobeGap }) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;

  const priorityConfig = {
    high: { label: "High priority", color: "#E53E3E", bg: "#FFF5F5", emoji: "🔴" },
    medium: { label: "Medium priority", color: "#DD6B20", bg: "#FFFAF0", emoji: "🟡" },
    low: { label: "Low priority", color: "#38A169", bg: "#F0FFF4", emoji: "🟢" },
  };
  const pc = priorityConfig[gap.priority];

  return (
    <Card variant="cartoon" padding="md">
      <View style={{ gap: spacing[3] }}>
        {/* Header */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <View style={{ flex: 1, gap: spacing[1] }}>
            <ThemedText variant="h3">{gap.description}</ThemedText>
            <ThemedText variant="caption" muted style={{ textTransform: "capitalize" }}>
              {gap.category}
            </ThemedText>
          </View>
          <View
            style={{
              paddingHorizontal: spacing[3],
              paddingVertical: spacing[1],
              borderRadius: borderRadius.full,
              backgroundColor: colors.accentLight,
              marginLeft: spacing[3],
            }}
          >
            <ThemedText variant="caption" style={{ color: colors.accent }}>
              {pc.emoji} {gap.priority}
            </ThemedText>
          </View>
        </View>

        {/* Reason */}
        <ThemedText variant="body" style={{ lineHeight: 20 }}>
          {gap.reason}
        </ThemedText>

        {/* Suggested items */}
        {gap.suggestedItems?.length > 0 && (
          <View style={{ gap: spacing[2] }}>
            <ThemedText variant="label">Look for:</ThemedText>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing[2] }}>
              {gap.suggestedItems.map((s, i) => (
                <View
                  key={i}
                  style={{
                    backgroundColor: colors.backgroundSecondary,
                    paddingHorizontal: spacing[3],
                    paddingVertical: spacing[1],
                    borderRadius: borderRadius.full,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                >
                  <ThemedText variant="caption">{s}</ThemedText>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Budget */}
        {gap.estimatedBudget != null && (
          <ThemedText variant="caption" muted>
            Budget guide: ~${(gap.estimatedBudget / 100).toFixed(0)}–${(gap.estimatedBudget / 100 * 1.5).toFixed(0)}
          </ThemedText>
        )}
      </View>
    </Card>
  );
}

// ─── Queue entry card ─────────────────────────────────────────

function QueueEntryCard({
  entry,
  onRemove,
  onWatchRestock,
}: {
  entry: QueueEntry;
  onRemove: (id: string) => void;
  onWatchRestock: (id: string) => void;
}) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;

  const statusConfig = {
    pending: { label: "Pending", color: colors.textMuted },
    purchased: { label: "Purchased ✓", color: "#38A169" },
    failed: { label: "Failed", color: "#E53E3E" },
    "restock-watch": { label: "👀 Watching for restock", color: colors.accent },
  };
  const sc = statusConfig[entry.status] ?? statusConfig.pending;

  return (
    <Card variant="flat" padding="md">
      <View style={{ gap: spacing[3] }}>
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: spacing[3] }}>
          <View style={{ flex: 1, gap: spacing[1] }}>
            <ThemedText variant="body" style={{ fontWeight: "600" }}>
              {entry.item.name}
            </ThemedText>
            <ThemedText variant="caption" muted>
              {entry.item.brand} · {entry.item.priceFormatted}
            </ThemedText>
            <ThemedText variant="caption" style={{ color: sc.color }}>
              {sc.label}
            </ThemedText>
            <ThemedText variant="caption" muted>
              {AUTONOMY_LABELS[entry.autonomyMode]}
            </ThemedText>
          </View>
          <Pressable
            onPress={() =>
              Alert.alert("Remove", `Remove ${entry.item.name} from queue?`, [
                { text: "Cancel", style: "cancel" },
                { text: "Remove", style: "destructive", onPress: () => onRemove(entry.id) },
              ])
            }
            style={{ padding: spacing[2] }}
          >
            <ThemedText style={{ fontSize: 16 }}>✕</ThemedText>
          </Pressable>
        </View>

        {/* Watch for restock button — only shown if pending and item marked out of stock */}
        {entry.status === "pending" && !entry.item.inStock && (
          <Button
            label="Watch for Restock 🔔"
            size="sm"
            variant="secondary"
            onPress={() => onWatchRestock(entry.id)}
          />
        )}
      </View>
    </Card>
  );
}

// ─── Autonomy mode picker ─────────────────────────────────────

function AutonomyPicker({
  mode,
  onSelect,
}: {
  mode: AutonomyMode;
  onSelect: (m: AutonomyMode) => void;
}) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;

  const modes = Object.values(AUTONOMY_MODES) as AutonomyMode[];

  return (
    <Card variant="elevated" padding="md">
      <View style={{ gap: spacing[3] }}>
        <View style={{ gap: spacing[1] }}>
          <ThemedText variant="h3">Purchase Mode</ThemedText>
          <ThemedText variant="body" muted>
            How should Colette handle purchases from your queue?
          </ThemedText>
        </View>
        {modes.map((m) => (
          <Pressable
            key={m}
            onPress={() => onSelect(m)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: spacing[3],
              paddingVertical: spacing[2],
            }}
          >
            <View
              style={{
                width: 20,
                height: 20,
                borderRadius: 10,
                borderWidth: 2,
                borderColor: mode === m ? colors.accent : colors.border,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {mode === m && (
                <View
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    backgroundColor: colors.accent,
                  }}
                />
              )}
            </View>
            <ThemedText
              variant="body"
              style={{ fontWeight: mode === m ? "600" : "400" }}
            >
              {AUTONOMY_LABELS[m]}
            </ThemedText>
          </Pressable>
        ))}
      </View>
    </Card>
  );
}

// ─── Picks tab ────────────────────────────────────────────────

function PicksTab() {
  const theme = useTheme();
  const { colors, spacing } = theme;

  const recommendations = useShopStore((s) => s.recommendations);
  const isLoading = useShopStore((s) => s.isLoadingRecs);
  const recsLastFetched = useShopStore((s) => s.recsLastFetched);
  const setRecommendations = useShopStore((s) => s.setRecommendations);
  const setLoadingRecs = useShopStore((s) => s.setLoadingRecs);
  const addToQueue = useShopStore((s) => s.addToQueue);
  const isInQueue = useShopStore((s) => s.isInQueue);

  const trendDNA = useTrendStore((s) => s.trendDNA);

  const fetchRecs = useCallback(async () => {
    setLoadingRecs(true);
    try {
      const vibe = trendDNA?.aesthetic?.join(",") ?? "";
      const trendAesthetics = trendDNA?.currentTrends
        ?.map((t) => t.name)
        .join(",") ?? "";
      const res = await fetch(
        `${API_BASE_URL}/api/shop/recommendations?vibe=${encodeURIComponent(vibe)}&trendAesthetics=${encodeURIComponent(trendAesthetics)}`
      );
      const { items } = await res.json();
      setRecommendations(items ?? []);
    } catch {
      // silent — store keeps previous recs
    } finally {
      setLoadingRecs(false);
    }
  }, [trendDNA]);

  useEffect(() => {
    if (!recsLastFetched) fetchRecs();
  }, []);

  const handleAddToQueue = async (item: ShopItem) => {
    await addToQueue(item);
    Alert.alert("Added to Queue! 🛒", `${item.name} has been added to your purchase queue.`);
  };

  if (isLoading) {
    return (
      <View style={{ gap: spacing[4], paddingTop: spacing[4] }}>
        {[1, 2, 3].map((i) => (
          <Card key={i} variant="elevated" padding="md">
            <View style={{ gap: spacing[3] }}>
              <View
                style={{
                  height: 20,
                  width: "60%",
                  backgroundColor: colors.backgroundSecondary,
                  borderRadius: 4,
                }}
              />
              <View
                style={{
                  height: 14,
                  width: "40%",
                  backgroundColor: colors.backgroundSecondary,
                  borderRadius: 4,
                }}
              />
              <View
                style={{
                  height: 40,
                  backgroundColor: colors.backgroundSecondary,
                  borderRadius: 4,
                }}
              />
            </View>
          </Card>
        ))}
      </View>
    );
  }

  return (
    <View style={{ gap: spacing[4] }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <ThemedText variant="body" muted>
          {recommendations.length} picks this week
        </ThemedText>
        <Pressable onPress={fetchRecs}>
          <ThemedText variant="caption" style={{ color: colors.accent }}>
            Refresh 🔄
          </ThemedText>
        </Pressable>
      </View>

      {recommendations.length === 0 ? (
        <Card variant="cartoon" padding="lg">
          <View style={{ alignItems: "center", gap: spacing[4] }}>
            <ThemedText style={{ fontSize: 40 }}>✨</ThemedText>
            <ThemedText variant="body" muted center>
              Connect your socials and add 10+ items to your closet to unlock personalised picks.
            </ThemedText>
            <Button label="Refresh Picks" onPress={fetchRecs} size="sm" />
          </View>
        </Card>
      ) : (
        recommendations.map((item) => (
          <ShopItemCard
            key={item.id}
            item={item}
            inQueue={isInQueue(item.id)}
            onAddToQueue={handleAddToQueue}
          />
        ))
      )}
    </View>
  );
}

// ─── Gaps tab ─────────────────────────────────────────────────

function GapsTab() {
  const theme = useTheme();
  const { colors, spacing } = theme;

  const gaps = useShopStore((s) => s.gaps);
  const isLoading = useShopStore((s) => s.isLoadingGaps);
  const setGaps = useShopStore((s) => s.setGaps);
  const setLoadingGaps = useShopStore((s) => s.setLoadingGaps);

  const items = useClosetStore((s) => s.items);
  const wardrobeSnapshot = useClosetStore((s) => s.wardrobeSnapshot);

  const analyzeGaps = useCallback(async () => {
    if (items.length < 5) return;
    setLoadingGaps(true);

    // Build category breakdown
    const categories: Record<string, number> = {};
    items.forEach((item) => {
      categories[item.category] = (categories[item.category] ?? 0) + 1;
    });

    try {
      const res = await fetch(`${API_BASE_URL}/api/shop/gaps`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          wardrobeSnapshot,
          categories,
          itemCount: items.length,
        }),
      });
      const { gaps: newGaps } = await res.json();
      setGaps(newGaps ?? []);
    } catch {
      // silent
    } finally {
      setLoadingGaps(false);
    }
  }, [items, wardrobeSnapshot]);

  if (items.length < 5) {
    return (
      <Card variant="cartoon" padding="lg">
        <View style={{ alignItems: "center", gap: spacing[4] }}>
          <ThemedText style={{ fontSize: 40 }}>🔍</ThemedText>
          <ThemedText variant="body" muted center>
            Add at least 5 items to your closet to unlock wardrobe gap analysis.
          </ThemedText>
          <ThemedText variant="caption" muted center>
            You have {items.length} item{items.length !== 1 ? "s" : ""}. Need {Math.max(0, 5 - items.length)} more.
          </ThemedText>
        </View>
      </Card>
    );
  }

  return (
    <View style={{ gap: spacing[4] }}>
      <Button
        label={isLoading ? "Analysing…" : "Analyse My Wardrobe 🔍"}
        onPress={analyzeGaps}
        fullWidth
        variant={gaps.length > 0 ? "secondary" : "primary"}
      />

      {isLoading && (
        <Card variant="elevated" padding="md">
          <View style={{ alignItems: "center", gap: spacing[3] }}>
            <ThemedText style={{ fontSize: 28 }}>🔍</ThemedText>
            <ThemedText variant="body" muted center>
              Colette is examining your wardrobe…
            </ThemedText>
          </View>
        </Card>
      )}

      {!isLoading && gaps.length > 0 && (
        <>
          <ThemedText variant="body" muted>
            {gaps.length} gap{gaps.length !== 1 ? "s" : ""} identified in your wardrobe
          </ThemedText>
          {gaps
            .sort((a, b) => {
              const order = { high: 0, medium: 1, low: 2 };
              return order[a.priority] - order[b.priority];
            })
            .map((gap) => (
              <GapCard key={gap.id} gap={gap} />
            ))}
        </>
      )}

      {!isLoading && gaps.length === 0 && (
        <Card variant="cartoon" padding="lg">
          <View style={{ alignItems: "center", gap: spacing[4] }}>
            <ThemedText style={{ fontSize: 40 }}>✨</ThemedText>
            <ThemedText variant="body" muted center>
              Tap "Analyse My Wardrobe" and Colette will identify what's missing from your closet.
            </ThemedText>
          </View>
        </Card>
      )}
    </View>
  );
}

// ─── Queue tab ────────────────────────────────────────────────

function QueueTab() {
  const theme = useTheme();
  const { colors, spacing } = theme;

  const queue = useShopStore((s) => s.queue);
  const autonomyMode = useShopStore((s) => s.autonomyMode);
  const removeFromQueue = useShopStore((s) => s.removeFromQueue);
  const updateQueueEntry = useShopStore((s) => s.updateQueueEntry);
  const setAutonomyMode = useShopStore((s) => s.setAutonomyMode);

  const handleWatchRestock = async (id: string) => {
    await updateQueueEntry(id, { status: "restock-watch" });
    Alert.alert(
      "Restock Watch Active 🔔",
      "Colette will notify you the moment this item comes back in stock."
    );
  };

  return (
    <View style={{ gap: spacing[4] }}>
      <AutonomyPicker mode={autonomyMode} onSelect={setAutonomyMode} />

      <ThemeDivider />

      {queue.length === 0 ? (
        <Card variant="flat" padding="md">
          <View style={{ alignItems: "center", gap: spacing[3] }}>
            <ThemedText style={{ fontSize: 32 }}>🛒</ThemedText>
            <ThemedText variant="body" muted center>
              Your queue is empty. Add items from Picks to get started.
            </ThemedText>
          </View>
        </Card>
      ) : (
        <>
          <ThemedText variant="body" muted>
            {queue.length} item{queue.length !== 1 ? "s" : ""} in queue
          </ThemedText>
          {queue.map((entry) => (
            <QueueEntryCard
              key={entry.id}
              entry={entry}
              onRemove={removeFromQueue}
              onWatchRestock={handleWatchRestock}
            />
          ))}
        </>
      )}
    </View>
  );
}

// ─── Main screen ─────────────────────────────────────────────

export default function ShopScreen() {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const [activeTab, setActiveTab] = useState<Tab>("picks");

  const queue = useShopStore((s) => s.queue);
  const loadFromStorage = useShopStore((s) => s.loadFromStorage);
  const loadCloset = useClosetStore((s) => s.loadFromStorage);
  const loadTrend = useTrendStore((s) => s.loadFromStorage);

  useEffect(() => {
    loadFromStorage();
    loadCloset();
    loadTrend();
  }, []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{ padding: spacing[6], gap: spacing[5] }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={{ gap: spacing[1] }}>
          <ThemedText variant="display" style={{ fontSize: 28 }}>
            Shop 🛍️
          </ThemedText>
          <ThemedText variant="bodySmall" muted>
            Curated picks · Wardrobe gaps · Your queue
          </ThemedText>
        </View>

        {/* Tab switcher */}
        <TabBar
          active={activeTab}
          onSelect={setActiveTab}
          queueCount={queue.filter((e) => e.status === "pending").length}
        />

        {/* Tab content */}
        {activeTab === "picks" && <PicksTab />}
        {activeTab === "gaps" && <GapsTab />}
        {activeTab === "queue" && <QueueTab />}
      </ScrollView>
    </SafeAreaView>
  );
}
