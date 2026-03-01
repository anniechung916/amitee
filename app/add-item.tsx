/**
 * Add Item Modal — multi-step:
 *   1. Photo picker / camera
 *   2. Processing (SSE upload pipeline with animated stages)
 *   3. Review & edit tags
 *   4. Saved ✓
 */
import React, { useState, useRef, useCallback } from "react";
import {
  View,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withRepeat,
  withTiming,
  withSequence,
  FadeIn,
  FadeOut,
  SlideInRight,
} from "react-native-reanimated";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ui/ThemedText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TagPill } from "@/components/ui/TagPill";
import { TagEditor } from "@/components/closet/TagEditor";
import { useClosetStore } from "@/store/closetStore";
import type { WardrobeItem } from "@/store/closetStore";
import {
  CLOTHING_CATEGORIES,
  ClothingCategory,
} from "@/constants/config";

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3001";

// ─── Stage config ─────────────────────────────────────────────

const STAGES = [
  { key: "uploading",    emoji: "📸", label: "Saving your photo..." },
  { key: "tagging",      emoji: "🔍", label: "Colette is studying your item..." },
  { key: "tagged",       emoji: "✅", label: "Item analyzed!" },
  { key: "cartoonizing", emoji: "🎨", label: "Creating cartoon version..." },
  { key: "cartoonized",  emoji: "🖼️", label: "Cartoon ready!" },
  { key: "saving",       emoji: "✨", label: "Adding to your closet..." },
] as const;

type Stage = (typeof STAGES)[number]["key"] | "done" | "error";

// ─── Color chip selector ──────────────────────────────────────

const COMMON_COLORS = [
  "black","white","red","pink","hot pink","rose","coral","orange",
  "yellow","green","sage","olive","blue","navy","purple","lavender",
  "beige","cream","tan","brown","grey","silver","gold","mint","teal",
];

const FORMALITY_OPTIONS: WardrobeItem["formality"][] = [
  "casual","smart-casual","formal",
];

const PATTERN_OPTIONS = [
  "solid","stripes","floral","plaid","animal-print","geometric","abstract","graphic","textured","other",
];

const SEASON_OPTIONS = ["spring","summer","fall","winter"];

// ─── Step 1: Photo ────────────────────────────────────────────

function PhotoStep({ onPhoto }: { onPhoto: (base64: string, uri: string) => void }) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;

  async function openPicker(useCamera: boolean) {
    const perm = useCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (perm.status !== "granted") {
      Alert.alert(
        "Permission needed",
        `Please allow ${useCamera ? "camera" : "photo library"} access in Settings.`
      );
      return;
    }

    const result = useCamera
      ? await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.85,
          base64: true,
          allowsEditing: true,
          aspect: [1, 1],
        })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.85,
          base64: true,
          allowsEditing: true,
          aspect: [1, 1],
        });

    if (!result.canceled && result.assets[0].base64) {
      onPhoto(result.assets[0].base64, result.assets[0].uri);
    }
  }

  return (
    <Animated.View
      entering={FadeIn.duration(300)}
      style={{ flex: 1, padding: spacing[6], gap: spacing[6] }}
    >
      {/* Header */}
      <View style={{ gap: spacing[2] }}>
        <ThemedText variant="display" style={{ fontSize: 26 }}>
          Add to Closet {theme.decorative.sparkleEmoji}
        </ThemedText>
        <ThemedText variant="body" muted>
          Take a photo or choose from your library. Colette will auto-tag it!
        </ThemedText>
      </View>

      {/* Photo source options */}
      <View style={{ gap: spacing[4] }}>
        <Pressable
          onPress={() => openPicker(true)}
          style={{
            borderRadius: borderRadius.lg,
            backgroundColor: colors.accent,
            padding: spacing[6],
            alignItems: "center",
            gap: spacing[3],
          }}
        >
          <ThemedText style={{ fontSize: 48 }}>📷</ThemedText>
          <ThemedText
            style={{
              fontSize: 18,
              fontWeight: "700",
              color: colors.buttonPrimaryText,
              fontFamily: theme.typography.displayFont,
            }}
          >
            Take Photo
          </ThemedText>
          <ThemedText
            style={{ fontSize: 13, color: colors.buttonPrimaryText, opacity: 0.8 }}
          >
            Best results with item on flat surface
          </ThemedText>
        </Pressable>

        <Pressable
          onPress={() => openPicker(false)}
          style={{
            borderRadius: borderRadius.lg,
            borderWidth: 2,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            padding: spacing[6],
            alignItems: "center",
            gap: spacing[3],
          }}
        >
          <ThemedText style={{ fontSize: 48 }}>🖼️</ThemedText>
          <ThemedText
            style={{
              fontSize: 18,
              fontWeight: "600",
              color: colors.textPrimary,
              fontFamily: theme.typography.displayFont,
            }}
          >
            Choose from Library
          </ThemedText>
          <ThemedText style={{ fontSize: 13, color: colors.textSecondary }}>
            Select an existing photo
          </ThemedText>
        </Pressable>
      </View>

      {/* Cancel */}
      <Button
        label="Cancel"
        variant="ghost"
        onPress={() => router.back()}
      />
    </Animated.View>
  );
}

// ─── Step 2: Processing ───────────────────────────────────────

function ProcessingStep({
  imageUri,
  currentStage,
  currentMessage,
  error,
}: {
  imageUri: string;
  currentStage: Stage;
  currentMessage: string;
  error?: string;
}) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;

  // Pulse animation for active stage
  const pulse = useSharedValue(1);
  React.useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.08, { duration: 600 }),
        withTiming(1, { duration: 600 })
      ),
      -1,
      true
    );
  }, []);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  const completedStages = STAGES.filter((s) => {
    const idx = STAGES.findIndex((st) => st.key === currentStage);
    return STAGES.indexOf(s) < idx;
  });

  const activeStageConfig = STAGES.find((s) => s.key === currentStage);

  return (
    <Animated.View
      entering={FadeIn.duration(300)}
      style={{ flex: 1, padding: spacing[6], gap: spacing[5] }}
    >
      {/* Image preview */}
      <View
        style={{
          borderRadius: borderRadius.cartoonCard,
          overflow: "hidden",
          aspectRatio: 1,
          borderWidth: 2,
          borderColor: colors.cartoonCardBorder,
          ...(theme.shadows.cartoon as object),
        }}
      >
        <Image
          source={{ uri: imageUri }}
          style={{ width: "100%", height: "100%" }}
          contentFit="cover"
        />
        {/* Overlay shimmer */}
        <View
          style={{
            ...StyleSheet.absoluteFillObject,
            backgroundColor: "rgba(0,0,0,0.25)",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {activeStageConfig && (
            <Animated.View style={[pulseStyle, { alignItems: "center", gap: spacing[2] }]}>
              <ThemedText style={{ fontSize: 48 }}>
                {activeStageConfig.emoji}
              </ThemedText>
            </Animated.View>
          )}
        </View>
      </View>

      {/* Stage progress */}
      <Card variant="flat" padding="md">
        <View style={{ gap: spacing[3] }}>
          {/* Active stage */}
          {activeStageConfig && !error && (
            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing[3] }}>
              <ActivityIndicator size="small" color={colors.accent} />
              <ThemedText variant="body" style={{ fontWeight: "600" }}>
                {currentMessage || activeStageConfig.label}
              </ThemedText>
            </View>
          )}

          {error && (
            <ThemedText style={{ color: colors.error, fontWeight: "600" }}>
              ⚠️ {error}
            </ThemedText>
          )}

          {/* Completed stages */}
          {completedStages.map((s) => (
            <View
              key={s.key}
              style={{ flexDirection: "row", alignItems: "center", gap: spacing[3] }}
            >
              <ThemedText
                style={{ fontSize: 16, color: colors.success }}
              >
                ✓
              </ThemedText>
              <ThemedText variant="bodySmall" style={{ color: colors.success }}>
                {s.label}
              </ThemedText>
            </View>
          ))}
        </View>
      </Card>

      <ThemedText variant="caption" muted center>
        This usually takes 10–20 seconds ☁️
      </ThemedText>
    </Animated.View>
  );
}

// Needed for ProcessingStep overlay
import { StyleSheet } from "react-native";

// ─── Step 3: Review & Edit ────────────────────────────────────

function ReviewStep({
  item,
  onChange,
  onSave,
  onCancel,
  isSaving,
}: {
  item: Partial<WardrobeItem>;
  onChange: (patch: Partial<WardrobeItem>) => void;
  onSave: () => void;
  onCancel: () => void;
  isSaving: boolean;
}) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;
  const cartoon = item.cartoonPhotoUrl;
  const original = item.originalPhotoUrl;
  const [showOriginal, setShowOriginal] = useState(false);

  const displayUri = showOriginal ? original : (cartoon ?? original);

  return (
    <Animated.View entering={SlideInRight.duration(300)} style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{ padding: spacing[6], gap: spacing[5], paddingBottom: 100 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={{ gap: spacing[1] }}>
          <ThemedText variant="display" style={{ fontSize: 24 }}>
            Review Item {theme.decorative.sparkleEmoji}
          </ThemedText>
          <ThemedText variant="body" muted>
            Colette has auto-tagged your item. Tweak anything!
          </ThemedText>
        </View>

        {/* Image toggle */}
        {displayUri && !displayUri.startsWith("data:") && (
          <View style={{ gap: spacing[2] }}>
            <View
              style={{
                borderRadius: borderRadius.cartoonCard,
                overflow: "hidden",
                aspectRatio: 1,
                borderWidth: 2,
                borderColor: colors.cartoonCardBorder,
                ...(theme.shadows.cartoon as object),
              }}
            >
              <Image
                source={{ uri: displayUri }}
                style={{ width: "100%", height: "100%" }}
                contentFit="cover"
              />
            </View>
            {cartoon && (
              <Pressable
                onPress={() => setShowOriginal((v) => !v)}
                style={{
                  alignSelf: "center",
                  paddingHorizontal: spacing[4],
                  paddingVertical: spacing[2],
                  borderRadius: borderRadius.full,
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <ThemedText style={{ fontSize: 12, color: colors.textSecondary }}>
                  {showOriginal ? "🎨 Show Cartoon" : "📷 Show Original"}
                </ThemedText>
              </Pressable>
            )}
          </View>
        )}

        {/* Name */}
        <View style={{ gap: spacing[2] }}>
          <ThemedText variant="label">Item Name</ThemedText>
          <TextInput
            value={item.name ?? ""}
            onChangeText={(text) => onChange({ name: text })}
            style={{
              backgroundColor: colors.inputBackground,
              borderWidth: 1,
              borderColor: colors.inputBorder,
              borderRadius: borderRadius.md,
              padding: spacing[3],
              color: colors.textPrimary,
              fontFamily: theme.typography.bodyFont,
              fontSize: 15,
            }}
          />
        </View>

        {/* Category */}
        <View style={{ gap: spacing[2] }}>
          <ThemedText variant="label">Category</ThemedText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: "row", gap: spacing[2] }}>
              {CLOTHING_CATEGORIES.map((cat) => (
                <Pressable
                  key={cat}
                  onPress={() => onChange({ category: cat })}
                  style={{
                    paddingHorizontal: spacing[3],
                    paddingVertical: spacing[2],
                    borderRadius: borderRadius.full,
                    backgroundColor:
                      item.category === cat ? colors.accent : colors.surface,
                    borderWidth: 1.5,
                    borderColor:
                      item.category === cat ? colors.accent : colors.border,
                  }}
                >
                  <ThemedText
                    style={{
                      fontSize: 12,
                      color:
                        item.category === cat
                          ? colors.buttonPrimaryText
                          : colors.textSecondary,
                      textTransform: "capitalize",
                    }}
                  >
                    {cat}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        </View>

        {/* Formality */}
        <View style={{ gap: spacing[2] }}>
          <ThemedText variant="label">Formality</ThemedText>
          <View style={{ flexDirection: "row", gap: spacing[2] }}>
            {FORMALITY_OPTIONS.map((f) => (
              <Pressable
                key={f}
                onPress={() => onChange({ formality: f })}
                style={{
                  paddingHorizontal: spacing[3],
                  paddingVertical: spacing[2],
                  borderRadius: borderRadius.full,
                  backgroundColor:
                    item.formality === f ? colors.accentMuted : colors.surface,
                  borderWidth: 1.5,
                  borderColor:
                    item.formality === f ? colors.accentMuted : colors.border,
                }}
              >
                <ThemedText
                  style={{
                    fontSize: 12,
                    color:
                      item.formality === f
                        ? colors.accentDark
                        : colors.textSecondary,
                    textTransform: "capitalize",
                  }}
                >
                  {f}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Season */}
        <View style={{ gap: spacing[2] }}>
          <ThemedText variant="label">Seasons</ThemedText>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing[2] }}>
            {SEASON_OPTIONS.map((s) => {
              const selected = item.season?.includes(s) ?? false;
              return (
                <Pressable
                  key={s}
                  onPress={() => {
                    const current = item.season ?? [];
                    onChange({
                      season: selected
                        ? current.filter((x) => x !== s)
                        : [...current, s],
                    });
                  }}
                  style={{
                    paddingHorizontal: spacing[3],
                    paddingVertical: spacing[2],
                    borderRadius: borderRadius.full,
                    backgroundColor: selected ? colors.accentMuted : colors.surface,
                    borderWidth: 1.5,
                    borderColor: selected ? colors.accentMuted : colors.border,
                  }}
                >
                  <ThemedText
                    style={{
                      fontSize: 12,
                      color: selected ? colors.accentDark : colors.textSecondary,
                      textTransform: "capitalize",
                    }}
                  >
                    {s}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Colors */}
        <TagEditor
          label="Colors"
          tags={item.colors ?? []}
          onChange={(colors) => onChange({ colors })}
          suggestions={COMMON_COLORS}
        />

        {/* Pattern */}
        <View style={{ gap: spacing[2] }}>
          <ThemedText variant="label">Pattern</ThemedText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: "row", gap: spacing[2] }}>
              {PATTERN_OPTIONS.map((p) => (
                <Pressable
                  key={p}
                  onPress={() => onChange({ pattern: p })}
                  style={{
                    paddingHorizontal: spacing[3],
                    paddingVertical: spacing[2],
                    borderRadius: borderRadius.full,
                    backgroundColor:
                      item.pattern === p ? colors.surface : colors.surface,
                    borderWidth: 1.5,
                    borderColor:
                      item.pattern === p ? colors.accent : colors.border,
                  }}
                >
                  <ThemedText
                    style={{
                      fontSize: 12,
                      color:
                        item.pattern === p
                          ? colors.accent
                          : colors.textSecondary,
                      textTransform: "capitalize",
                    }}
                  >
                    {p}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        </View>

        {/* Style tags */}
        <TagEditor
          label="Style Tags"
          tags={item.styleTags ?? []}
          onChange={(styleTags) => onChange({ styleTags })}
          maxTags={15}
        />

        {/* Brand + Notes */}
        <View style={{ gap: spacing[3] }}>
          <View style={{ gap: spacing[1] }}>
            <ThemedText variant="label">Brand (optional)</ThemedText>
            <TextInput
              value={item.brand ?? ""}
              onChangeText={(text) => onChange({ brand: text || undefined })}
              placeholder="e.g. Zara, H&M, vintage..."
              placeholderTextColor={colors.inputPlaceholder}
              style={{
                backgroundColor: colors.inputBackground,
                borderWidth: 1,
                borderColor: colors.inputBorder,
                borderRadius: borderRadius.md,
                padding: spacing[3],
                color: colors.textPrimary,
                fontFamily: theme.typography.bodyFont,
                fontSize: 14,
              }}
            />
          </View>

          <View style={{ gap: spacing[1] }}>
            <ThemedText variant="label">Notes (optional)</ThemedText>
            <TextInput
              value={item.notes ?? ""}
              onChangeText={(text) => onChange({ notes: text || undefined })}
              placeholder="Where you got it, size, memories..."
              placeholderTextColor={colors.inputPlaceholder}
              multiline
              numberOfLines={3}
              style={{
                backgroundColor: colors.inputBackground,
                borderWidth: 1,
                borderColor: colors.inputBorder,
                borderRadius: borderRadius.md,
                padding: spacing[3],
                color: colors.textPrimary,
                fontFamily: theme.typography.bodyFont,
                fontSize: 14,
                textAlignVertical: "top",
                minHeight: 72,
              }}
            />
          </View>
        </View>
      </ScrollView>

      {/* Sticky save bar */}
      <View
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          padding: spacing[4],
          paddingBottom: spacing[6],
          backgroundColor: colors.background,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          flexDirection: "row",
          gap: spacing[3],
        }}
      >
        <Button
          label="Cancel"
          variant="ghost"
          onPress={onCancel}
          style={{ flex: 1 }}
        />
        <Button
          label={isSaving ? "Saving..." : "Save to Closet ✨"}
          onPress={onSave}
          disabled={isSaving || !item.name}
          style={{ flex: 2 }}
        />
      </View>
    </Animated.View>
  );
}

// ─── Step 4: Success ──────────────────────────────────────────

function SuccessStep({ item, onDone }: { item: Partial<WardrobeItem>; onDone: () => void }) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;
  const scale = useSharedValue(0.5);

  React.useEffect(() => {
    scale.value = withSpring(1, { damping: 12, stiffness: 180 });
    const t = setTimeout(onDone, 2200);
    return () => clearTimeout(t);
  }, []);

  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View
      entering={FadeIn.duration(400)}
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        padding: spacing[8],
        gap: spacing[5],
      }}
    >
      <Animated.View style={animStyle}>
        <ThemedText style={{ fontSize: 88 }}>✨</ThemedText>
      </Animated.View>

      <View style={{ gap: spacing[2], alignItems: "center" }}>
        <ThemedText variant="display" center style={{ fontSize: 28 }}>
          Added to Closet!
        </ThemedText>
        <ThemedText variant="body" muted center>
          {item.name ?? "Your item"} is now in your digital wardrobe
        </ThemedText>
      </View>

      {item.cartoonPhotoUrl && !item.cartoonPhotoUrl.startsWith("data:") && (
        <View
          style={{
            width: 160,
            height: 160,
            borderRadius: borderRadius.cartoonCard,
            overflow: "hidden",
            borderWidth: 2,
            borderColor: colors.cartoonCardBorder,
          }}
        >
          <Image
            source={{ uri: item.cartoonPhotoUrl }}
            style={{ width: "100%", height: "100%" }}
            contentFit="cover"
          />
        </View>
      )}
    </Animated.View>
  );
}

// ─── Root modal screen ────────────────────────────────────────

type Step = "photo" | "processing" | "review" | "success";

export default function AddItemScreen() {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const addItem = useClosetStore((s) => s.addItem);

  const [step, setStep] = useState<Step>("photo");
  const [imageUri, setImageUri] = useState<string>("");
  const [currentStage, setCurrentStage] = useState<Stage>("uploading");
  const [stageMessage, setStageMessage] = useState("");
  const [uploadError, setUploadError] = useState<string>();
  const [draftItem, setDraftItem] = useState<Partial<WardrobeItem>>({});
  const [isSaving, setIsSaving] = useState(false);

  // ── After photo selected: begin upload pipeline ──────────────

  const handlePhoto = useCallback(async (base64: string, uri: string) => {
    setImageUri(uri);
    setStep("processing");
    setUploadError(undefined);
    setCurrentStage("uploading");

    try {
      const response = await fetch(`${API_URL}/api/wardrobe/upload`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64 }),
      });

      if (!response.ok || !response.body) {
        throw new Error(`Upload failed: ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        // Parse SSE lines
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (line.startsWith("data:")) {
            try {
              const json = JSON.parse(line.slice(5).trim());
              if (json.stage) {
                setCurrentStage(json.stage as Stage);
                if (json.message) setStageMessage(json.message);
                if (json.tags) {
                  setDraftItem((prev) => ({ ...prev, ...json.tags }));
                }
                if (json.cartoonUrl) {
                  setDraftItem((prev) => ({
                    ...prev,
                    cartoonPhotoUrl: json.cartoonUrl,
                  }));
                }
              }
              if (json.item) {
                setDraftItem(json.item);
                setStep("review");
              }
            } catch {
              // skip malformed SSE line
            }
          }
        }
      }
    } catch (err: any) {
      setUploadError(err.message ?? "Upload failed");
      // Still allow review with basic data
      setTimeout(() => {
        if (step !== "review") {
          setDraftItem((prev) => ({
            ...prev,
            originalPhotoUrl: `data:image/jpeg;base64,${base64.slice(0, 20)}...`,
            colors: prev.colors ?? [],
            season: prev.season ?? [],
            styleTags: prev.styleTags ?? [],
            formality: prev.formality ?? "casual",
            category: prev.category ?? "tops",
            name: prev.name ?? "",
            description: prev.description ?? "",
            pattern: prev.pattern ?? "solid",
            fabric: prev.fabric ?? "",
            timesWorn: 0,
            outfitHistory: [],
          }));
          setStep("review");
        }
      }, 1500);
    }
  }, [step]);

  // ── Save to local store ─────────────────────────────────────

  const handleSave = useCallback(async () => {
    if (!draftItem.name) return;
    setIsSaving(true);

    const now = new Date().toISOString();
    const fullItem: WardrobeItem = {
      id: draftItem.id ?? `local_${Date.now()}`,
      originalPhotoUrl: draftItem.originalPhotoUrl ?? "",
      cartoonPhotoUrl: draftItem.cartoonPhotoUrl,
      tryOnRenderUrl: undefined,
      category: draftItem.category ?? "tops",
      colors: draftItem.colors ?? [],
      pattern: draftItem.pattern ?? "solid",
      fabric: draftItem.fabric ?? "",
      season: draftItem.season ?? [],
      formality: draftItem.formality ?? "casual",
      styleTags: draftItem.styleTags ?? [],
      brand: draftItem.brand,
      description: draftItem.description ?? "",
      name: draftItem.name,
      purchasePrice: draftItem.purchasePrice,
      storeOfOrigin: draftItem.storeOfOrigin,
      notes: draftItem.notes,
      timesWorn: 0,
      outfitHistory: [],
      createdAt: draftItem.createdAt ?? now,
      updatedAt: now,
    };

    await addItem(fullItem);
    setIsSaving(false);
    setStep("success");
  }, [draftItem, addItem]);

  const handleDone = useCallback(() => {
    router.back();
  }, []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {step === "photo" && <PhotoStep onPhoto={handlePhoto} />}

        {step === "processing" && (
          <ProcessingStep
            imageUri={imageUri}
            currentStage={currentStage}
            currentMessage={stageMessage}
            error={uploadError}
          />
        )}

        {step === "review" && (
          <ReviewStep
            item={draftItem}
            onChange={(patch) => setDraftItem((prev) => ({ ...prev, ...patch }))}
            onSave={handleSave}
            onCancel={() => router.back()}
            isSaving={isSaving}
          />
        )}

        {step === "success" && (
          <SuccessStep item={draftItem} onDone={handleDone} />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
