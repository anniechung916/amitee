/**
 * Try-On Studio — pick any closet item and render it on your AI body model
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  ScrollView,
  FlatList,
  Image,
  Pressable,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from "react-native-reanimated";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ui/ThemedText";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ThemeDivider } from "@/components/decorative/BowDivider";
import { useClosetStore, WardrobeItem } from "@/store/closetStore";
import { API_BASE_URL } from "@/constants/config";

const BODY_MODEL_KEY = "@amifee/body_model_id";

// ─── Shimmer loading animation ───────────────────────────────

function RenderShimmer() {
  const theme = useTheme();
  const { colors } = theme;
  const opacity = useSharedValue(0.4);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 700, easing: Easing.ease }),
        withTiming(0.4, { duration: 700, easing: Easing.ease })
      ),
      -1,
      false
    );
  }, []);

  const anim = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={[
        {
          width: "100%",
          height: "100%",
          backgroundColor: colors.backgroundSecondary,
          borderRadius: 16,
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
        },
        anim,
      ]}
    >
      <ThemedText style={{ fontSize: 48 }}>🪞</ThemedText>
      <ThemedText
        variant="body"
        muted
        center
        style={{ paddingHorizontal: 32 }}
      >
        Colette is styling you…
      </ThemedText>
    </Animated.View>
  );
}

// ─── Item picker cell ─────────────────────────────────────────

function ItemCell({
  item,
  selected,
  onPress,
}: {
  item: WardrobeItem;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;
  const photoUrl = item.cartoonPhotoUrl ?? item.originalPhotoUrl;

  return (
    <Pressable onPress={onPress} style={{ width: 88, gap: spacing[1] }}>
      <View
        style={{
          width: 88,
          height: 108,
          borderRadius: borderRadius.lg,
          overflow: "hidden",
          borderWidth: selected ? 2.5 : 1,
          borderColor: selected ? colors.accent : colors.border,
        }}
      >
        {photoUrl ? (
          <Image
            source={{ uri: photoUrl }}
            style={{ width: "100%", height: "100%" }}
            resizeMode="cover"
          />
        ) : (
          <View
            style={{
              flex: 1,
              backgroundColor: colors.backgroundSecondary,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ThemedText style={{ fontSize: 28 }}>👗</ThemedText>
          </View>
        )}
        {selected && (
          <View
            style={{
              position: "absolute",
              top: 4,
              right: 4,
              width: 20,
              height: 20,
              borderRadius: 10,
              backgroundColor: colors.accent,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ThemedText style={{ fontSize: 10, color: colors.background }}>✓</ThemedText>
          </View>
        )}
      </View>
      <ThemedText
        variant="caption"
        center
        numberOfLines={2}
        style={{ lineHeight: 14 }}
      >
        {item.name}
      </ThemedText>
    </Pressable>
  );
}

// ─── Render history card ──────────────────────────────────────

function RenderHistoryCard({
  item,
  onRetry,
}: {
  item: WardrobeItem;
  onRetry: (item: WardrobeItem) => void;
}) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;
  if (!item.tryOnRenderUrl) return null;

  return (
    <View style={{ width: 120, gap: spacing[1] }}>
      <View
        style={{
          width: 120,
          height: 160,
          borderRadius: borderRadius.lg,
          overflow: "hidden",
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        <Image
          source={{ uri: item.tryOnRenderUrl }}
          style={{ width: "100%", height: "100%" }}
          resizeMode="cover"
        />
      </View>
      <ThemedText variant="caption" center numberOfLines={1}>
        {item.name}
      </ThemedText>
      <Pressable onPress={() => onRetry(item)}>
        <ThemedText
          variant="caption"
          center
          style={{ color: colors.accent }}
        >
          Re-try
        </ThemedText>
      </Pressable>
    </View>
  );
}

// ─── Main screen ─────────────────────────────────────────────

type TryOnStatus = "idle" | "generating" | "done" | "error";

export default function TryOnStudioScreen() {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;

  const items = useClosetStore((s) => s.items);
  const loadCloset = useClosetStore((s) => s.loadFromStorage);
  const updateItem = useClosetStore((s) => s.updateItem);

  const [bodyModelId, setBodyModelId] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<WardrobeItem | null>(null);
  const [renderUrl, setRenderUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<TryOnStatus>("idle");
  const [statusMessage, setStatusMessage] = useState("");

  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    loadCloset();
    AsyncStorage.getItem(BODY_MODEL_KEY).then((id) => {
      if (id) setBodyModelId(id);
    });
    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, []);

  // ── Try-on trigger ────────────────────────────────────────

  const handleTryOn = useCallback(async () => {
    if (!selectedItem || status === "generating") return;

    if (!bodyModelId) {
      Alert.alert(
        "Body model not ready",
        "Complete the body scan in Settings to enable virtual try-on.",
        [{ text: "OK" }]
      );
      return;
    }

    const imageUrl = selectedItem.cartoonPhotoUrl ?? selectedItem.originalPhotoUrl;
    if (!imageUrl) {
      Alert.alert("No photo", "This item doesn't have a photo to try on.");
      return;
    }

    setStatus("generating");
    setRenderUrl(null);
    setStatusMessage("Starting try-on…");

    try {
      const res = await fetch(`${API_BASE_URL}/api/body-model/try-on`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          modelId: bodyModelId,
          itemImageUrl: imageUrl,
          itemId: selectedItem.id,
        }),
      });
      const data = await res.json();

      if (data.status === "COMPLETED") {
        // Dev mode or instant result
        const url = data.renderUrl ?? imageUrl;
        setRenderUrl(url);
        setStatus("done");
        setStatusMessage("Try-on complete ✨");
      } else if (data.jobId) {
        // Poll for completion
        setStatusMessage("Rendering your look…");
        pollForResult(data.jobId, imageUrl);
      } else {
        throw new Error("Unexpected response");
      }
    } catch {
      setStatus("error");
      setStatusMessage("Something went wrong. Please try again.");
    }
  }, [selectedItem, bodyModelId, status]);

  const pollForResult = (jobId: string, fallbackUrl: string) => {
    let attempts = 0;
    const MAX = 20; // 60 seconds total

    pollTimerRef.current = setInterval(async () => {
      attempts++;
      if (attempts > MAX) {
        clearInterval(pollTimerRef.current!);
        setStatus("error");
        setStatusMessage("Timed out. Please try again.");
        return;
      }

      try {
        const res = await fetch(`${API_BASE_URL}/api/body-model/try-on/${jobId}`);
        const data = await res.json();

        if (data.status === "COMPLETED") {
          clearInterval(pollTimerRef.current!);
          const url = data.renderUrl ?? fallbackUrl;
          setRenderUrl(url);
          setStatus("done");
          setStatusMessage("Try-on complete ✨");
        } else if (data.status === "FAILED") {
          clearInterval(pollTimerRef.current!);
          setStatus("error");
          setStatusMessage("Render failed. Please try again.");
        }
      } catch {
        // Keep polling on transient errors
      }
    }, 3000);
  };

  // ── Save render to wardrobe ───────────────────────────────

  const handleSaveRender = async () => {
    if (!selectedItem || !renderUrl) return;
    await updateItem(selectedItem.id, { tryOnRenderUrl: renderUrl });
    Alert.alert("Saved! 💕", "Your try-on render has been saved to your wardrobe.");
  };

  // ── Render ────────────────────────────────────────────────

  const itemsWithRenders = items.filter((i) => i.tryOnRenderUrl);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{ padding: spacing[6], gap: spacing[5] }}
        showsVerticalScrollIndicator={false}
      >
        {/* Render panel */}
        <View
          style={{
            width: "100%",
            height: 340,
            borderRadius: borderRadius.xl,
            overflow: "hidden",
            backgroundColor: colors.backgroundSecondary,
            borderWidth: 1.5,
            borderColor: colors.border,
          }}
        >
          {status === "generating" ? (
            <RenderShimmer />
          ) : renderUrl ? (
            <Image
              source={{ uri: renderUrl }}
              style={{ width: "100%", height: "100%" }}
              resizeMode="contain"
            />
          ) : (
            <View
              style={{
                flex: 1,
                alignItems: "center",
                justifyContent: "center",
                gap: spacing[3],
              }}
            >
              <ThemedText style={{ fontSize: 64 }}>🪞</ThemedText>
              <ThemedText variant="body" muted center style={{ paddingHorizontal: 40 }}>
                {selectedItem
                  ? `Ready to try on\n${selectedItem.name}`
                  : "Select a closet item below\nto see it on your body model"}
              </ThemedText>
            </View>
          )}
        </View>

        {/* Status + actions */}
        {status !== "idle" && (
          <View style={{ gap: spacing[3], alignItems: "center" }}>
            {status === "generating" && (
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing[2] }}>
                <ActivityIndicator size="small" color={colors.accent} />
                <ThemedText variant="body" muted>{statusMessage}</ThemedText>
              </View>
            )}
            {status === "done" && (
              <View style={{ gap: spacing[3], width: "100%" }}>
                <ThemedText variant="body" center style={{ color: colors.accent }}>
                  ✨ {statusMessage}
                </ThemedText>
                <View style={{ flexDirection: "row", gap: spacing[3] }}>
                  <Button
                    label="Save to Wardrobe 💾"
                    onPress={handleSaveRender}
                    style={{ flex: 1 }}
                  />
                  <Button
                    label="Try Again"
                    variant="secondary"
                    onPress={() => { setStatus("idle"); setRenderUrl(null); }}
                    style={{ flex: 1 }}
                  />
                </View>
              </View>
            )}
            {status === "error" && (
              <View style={{ gap: spacing[3], width: "100%" }}>
                <ThemedText variant="body" center muted>{statusMessage}</ThemedText>
                <Button
                  label="Try Again"
                  variant="secondary"
                  onPress={() => { setStatus("idle"); setRenderUrl(null); }}
                  fullWidth
                />
              </View>
            )}
          </View>
        )}

        {/* Try-on button — shown when item selected and not generating */}
        {selectedItem && (status === "idle" || status === "done") && (
          <Button
            label={`Try On: ${selectedItem.name} ✨`}
            onPress={handleTryOn}
            fullWidth
          />
        )}

        {/* No body model warning */}
        {!bodyModelId && (
          <Card variant="cartoon" padding="md">
            <View style={{ gap: spacing[2] }}>
              <ThemedText variant="label">⚠️ Body model not set up</ThemedText>
              <ThemedText variant="body" muted>
                Complete the body scan in Settings to enable full virtual try-on. You can still preview items.
              </ThemedText>
            </View>
          </Card>
        )}

        <ThemeDivider />

        {/* Item picker */}
        <View style={{ gap: spacing[3] }}>
          <ThemedText variant="h2">Your Closet</ThemedText>

          {items.length === 0 ? (
            <Card variant="flat" padding="md">
              <ThemedText variant="body" muted center>
                Add items to your closet to start trying them on.
              </ThemedText>
            </Card>
          ) : (
            <FlatList
              data={items}
              keyExtractor={(item) => item.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing[3], paddingVertical: spacing[2] }}
              renderItem={({ item }) => (
                <ItemCell
                  item={item}
                  selected={selectedItem?.id === item.id}
                  onPress={() => {
                    setSelectedItem((prev) =>
                      prev?.id === item.id ? null : item
                    );
                    setStatus("idle");
                    setRenderUrl(null);
                  }}
                />
              )}
            />
          )}
        </View>

        {/* Render history */}
        {itemsWithRenders.length > 0 && (
          <>
            <ThemeDivider />
            <View style={{ gap: spacing[3] }}>
              <ThemedText variant="h2">Previous Renders</ThemedText>
              <FlatList
                data={itemsWithRenders}
                keyExtractor={(item) => item.id}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: spacing[4], paddingVertical: spacing[2] }}
                renderItem={({ item }) => (
                  <RenderHistoryCard
                    item={item}
                    onRetry={(i) => {
                      setSelectedItem(i);
                      setStatus("idle");
                      setRenderUrl(null);
                    }}
                  />
                )}
              />
            </View>
          </>
        )}

        <View style={{ height: spacing[8] }} />
      </ScrollView>
    </SafeAreaView>
  );
}
