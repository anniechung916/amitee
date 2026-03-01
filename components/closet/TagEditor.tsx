/**
 * TagEditor — inline add/remove tag pills with a "+" input.
 * Used in the add-item review step and edit-tags screen.
 */
import React, { useState } from "react";
import { View, TextInput, Pressable, ScrollView } from "react-native";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ui/ThemedText";
import { TagPill } from "@/components/ui/TagPill";

interface TagEditorProps {
  label: string;
  tags: string[];
  onChange: (tags: string[]) => void;
  suggestions?: string[];
  maxTags?: number;
  editable?: boolean;
}

export function TagEditor({
  label,
  tags,
  onChange,
  suggestions = [],
  maxTags = 20,
  editable = true,
}: TagEditorProps) {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;
  const [inputValue, setInputValue] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);

  function addTag(tag: string) {
    const cleaned = tag.trim().toLowerCase();
    if (!cleaned || tags.includes(cleaned) || tags.length >= maxTags) return;
    onChange([...tags, cleaned]);
    setInputValue("");
    setShowSuggestions(false);
  }

  function removeTag(tag: string) {
    onChange(tags.filter((t) => t !== tag));
  }

  const filteredSuggestions = suggestions.filter(
    (s) =>
      !tags.includes(s) &&
      s.toLowerCase().includes(inputValue.toLowerCase()) &&
      inputValue.length > 0
  );

  return (
    <View style={{ gap: spacing[2] }}>
      <ThemedText variant="label">{label}</ThemedText>

      {/* Current tags */}
      {tags.length > 0 && (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing[2] }}>
          {tags.map((tag) => (
            <TagPill
              key={tag}
              label={tag}
              removable={editable}
              onRemove={() => removeTag(tag)}
            />
          ))}
        </View>
      )}

      {/* Add input */}
      {editable && (
        <View style={{ gap: spacing[1] }}>
          <View
            style={{
              flexDirection: "row",
              gap: spacing[2],
              alignItems: "center",
            }}
          >
            <TextInput
              value={inputValue}
              onChangeText={(text) => {
                setInputValue(text);
                setShowSuggestions(text.length > 0);
              }}
              onSubmitEditing={() => addTag(inputValue)}
              placeholder="Add tag..."
              placeholderTextColor={colors.inputPlaceholder}
              returnKeyType="done"
              style={{
                flex: 1,
                height: 36,
                backgroundColor: colors.inputBackground,
                borderWidth: 1,
                borderColor: colors.inputBorder,
                borderRadius: borderRadius.md,
                paddingHorizontal: spacing[3],
                color: colors.textPrimary,
                fontFamily: theme.typography.bodyFont,
                fontSize: 13,
              }}
            />
            <Pressable
              onPress={() => addTag(inputValue)}
              style={{
                height: 36,
                paddingHorizontal: spacing[3],
                borderRadius: borderRadius.md,
                backgroundColor: colors.accentMuted,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <ThemedText
                style={{
                  fontSize: 13,
                  color: colors.accentDark,
                  fontWeight: "600",
                }}
              >
                Add
              </ThemedText>
            </Pressable>
          </View>

          {/* Suggestions dropdown */}
          {showSuggestions && filteredSuggestions.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing[2] }}
            >
              {filteredSuggestions.slice(0, 8).map((s) => (
                <Pressable
                  key={s}
                  onPress={() => addTag(s)}
                  style={{
                    paddingHorizontal: spacing[3],
                    paddingVertical: spacing[1],
                    borderRadius: borderRadius.full,
                    backgroundColor: colors.accentLight,
                    borderWidth: 1,
                    borderColor: colors.accent,
                  }}
                >
                  <ThemedText
                    style={{
                      fontSize: 12,
                      color: colors.accentDark,
                    }}
                  >
                    + {s}
                  </ThemedText>
                </Pressable>
              ))}
            </ScrollView>
          )}
        </View>
      )}
    </View>
  );
}
