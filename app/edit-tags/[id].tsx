/**
 * Edit Tags screen — full tag editing for an existing wardrobe item.
 * Accessible via item detail screen "Edit Tags" button.
 */
import React, { useState } from "react";
import {
  View,
  ScrollView,
  TextInput,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ui/ThemedText";
import { Button } from "@/components/ui/Button";
import { TagEditor } from "@/components/closet/TagEditor";
import { useClosetStore } from "@/store/closetStore";
import type { WardrobeItem } from "@/store/closetStore";
import { CLOTHING_CATEGORIES } from "@/constants/config";

const FORMALITY_OPTIONS: WardrobeItem["formality"][] = [
  "casual", "smart-casual", "formal",
];
const SEASON_OPTIONS = ["spring", "summer", "fall", "winter"];
const PATTERN_OPTIONS = [
  "solid","stripes","floral","plaid","animal-print","geometric","abstract","graphic","textured","other",
];
const COMMON_COLORS = [
  "black","white","red","pink","hot pink","coral","orange","yellow","green",
  "sage","olive","blue","navy","purple","lavender","beige","cream","tan",
  "brown","grey","silver","gold","mint","teal",
];

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3001";

export default function EditTagsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;

  const { items, updateItem } = useClosetStore();
  const item = items.find((i) => i.id === id);

  const [draft, setDraft] = useState<Partial<WardrobeItem>>(item ?? {});
  const [isSaving, setIsSaving] = useState(false);

  if (!item) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ThemedText variant="body" muted>Item not found.</ThemedText>
        </View>
      </SafeAreaView>
    );
  }

  function patch(update: Partial<WardrobeItem>) {
    setDraft((prev) => ({ ...prev, ...update }));
  }

  async function handleSave() {
    setIsSaving(true);
    try {
      await updateItem(id!, {
        name: draft.name,
        category: draft.category,
        colors: draft.colors,
        pattern: draft.pattern,
        fabric: draft.fabric,
        season: draft.season,
        formality: draft.formality,
        styleTags: draft.styleTags,
        brand: draft.brand,
        description: draft.description,
        notes: draft.notes,
      });

      // Sync to backend if connected
      if (process.env.EXPO_PUBLIC_API_URL) {
        await fetch(`${API_URL}/api/wardrobe/items/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(draft),
        }).catch(() => {}); // non-fatal
      }

      router.back();
    } catch {
      Alert.alert("Error", "Could not save changes. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={{ padding: spacing[6], gap: spacing[5], paddingBottom: 100 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Name */}
          <View style={{ gap: spacing[2] }}>
            <ThemedText variant="label">Item Name</ThemedText>
            <TextInput
              value={draft.name ?? ""}
              onChangeText={(t) => patch({ name: t })}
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
                    onPress={() => patch({ category: cat })}
                    style={{
                      paddingHorizontal: spacing[3],
                      paddingVertical: spacing[2],
                      borderRadius: borderRadius.full,
                      backgroundColor:
                        draft.category === cat ? colors.accent : colors.surface,
                      borderWidth: 1.5,
                      borderColor:
                        draft.category === cat ? colors.accent : colors.border,
                    }}
                  >
                    <ThemedText
                      style={{
                        fontSize: 12,
                        color:
                          draft.category === cat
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
                  onPress={() => patch({ formality: f })}
                  style={{
                    paddingHorizontal: spacing[3],
                    paddingVertical: spacing[2],
                    borderRadius: borderRadius.full,
                    backgroundColor:
                      draft.formality === f ? colors.accentMuted : colors.surface,
                    borderWidth: 1.5,
                    borderColor:
                      draft.formality === f ? colors.accentMuted : colors.border,
                  }}
                >
                  <ThemedText
                    style={{
                      fontSize: 12,
                      color:
                        draft.formality === f ? colors.accentDark : colors.textSecondary,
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
                const selected = draft.season?.includes(s) ?? false;
                return (
                  <Pressable
                    key={s}
                    onPress={() => {
                      const current = draft.season ?? [];
                      patch({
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
            tags={draft.colors ?? []}
            onChange={(c) => patch({ colors: c })}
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
                    onPress={() => patch({ pattern: p })}
                    style={{
                      paddingHorizontal: spacing[3],
                      paddingVertical: spacing[2],
                      borderRadius: borderRadius.full,
                      backgroundColor: colors.surface,
                      borderWidth: 1.5,
                      borderColor:
                        draft.pattern === p ? colors.accent : colors.border,
                    }}
                  >
                    <ThemedText
                      style={{
                        fontSize: 12,
                        color:
                          draft.pattern === p ? colors.accent : colors.textSecondary,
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
            tags={draft.styleTags ?? []}
            onChange={(t) => patch({ styleTags: t })}
            maxTags={15}
          />

          {/* Fabric */}
          <View style={{ gap: spacing[1] }}>
            <ThemedText variant="label">Fabric</ThemedText>
            <TextInput
              value={draft.fabric ?? ""}
              onChangeText={(t) => patch({ fabric: t })}
              placeholder="e.g. cotton, silk, denim..."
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

          {/* Brand */}
          <View style={{ gap: spacing[1] }}>
            <ThemedText variant="label">Brand</ThemedText>
            <TextInput
              value={draft.brand ?? ""}
              onChangeText={(t) => patch({ brand: t || undefined })}
              placeholder="e.g. Zara, vintage..."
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

          {/* Notes */}
          <View style={{ gap: spacing[1] }}>
            <ThemedText variant="label">Notes</ThemedText>
            <TextInput
              value={draft.notes ?? ""}
              onChangeText={(t) => patch({ notes: t || undefined })}
              placeholder="Where you got it, size notes..."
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
        </ScrollView>

        {/* Save bar */}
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
            onPress={() => router.back()}
            style={{ flex: 1 }}
          />
          <Button
            label={isSaving ? "Saving..." : "Save Changes"}
            onPress={handleSave}
            disabled={isSaving}
            style={{ flex: 2 }}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
