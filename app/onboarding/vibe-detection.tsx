/**
 * Onboarding Step 2 — Vibe Detection
 * User uploads 3-10 outfit inspiration photos.
 * Claude Vision analyzes them and returns a structured vibe profile.
 */
import React, { useState } from "react";
import {
  View,
  ScrollView,
  Pressable,
  Image,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import Animated, {
  FadeInUp,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import { useTheme } from "@/hooks/useTheme";
import { useUser, VibeProfile } from "@/context/UserContext";
import { ThemedText } from "@/components/ui/ThemedText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StepHeader } from "@/components/onboarding/StepHeader";
import { ThemeDivider } from "@/components/decorative/BowDivider";
import { API_BASE_URL } from "@/constants/config";

interface SelectedImage {
  uri: string;
  base64?: string;
}

export default function VibeDetectionScreen() {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;
  const { updateVibeProfile, updateProfile } = useUser();

  const [images, setImages] = useState<SelectedImage[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [vibeResult, setVibeResult] = useState<VibeProfile | null>(null);

  const pickImages = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      selectionLimit: 10,
      quality: 0.7,
      base64: true,
    });

    if (!result.canceled) {
      const newImages: SelectedImage[] = result.assets.map((a) => ({
        uri: a.uri,
        base64: a.base64 ?? undefined,
      }));
      setImages((prev) => {
        const combined = [...prev, ...newImages];
        return combined.slice(0, 10);
      });
    }
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const analyzeVibe = async () => {
    if (images.length < 3) {
      Alert.alert(
        "Add more photos",
        "Upload at least 3 outfit inspiration photos for the best vibe analysis."
      );
      return;
    }

    setIsAnalyzing(true);
    try {
      const payload = {
        images: images.map((img) => ({
          base64: img.base64,
          uri: img.uri,
        })),
      };

      const res = await fetch(`${API_BASE_URL}/api/vibe/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Analysis failed");

      const profile: VibeProfile = await res.json();
      setVibeResult(profile);
    } catch (err) {
      Alert.alert(
        "Analysis failed",
        "Couldn't analyze your vibe right now. Try again or skip to continue."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleContinue = async () => {
    if (vibeResult) {
      await updateVibeProfile(vibeResult);
    }
    await updateProfile({ onboardingStep: 2 });
    router.push("/onboarding/social-connect");
  };

  const handleSkip = async () => {
    await updateProfile({ onboardingStep: 2 });
    router.push("/onboarding/social-connect");
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.background }}
      edges={["top"]}
    >
      <ScrollView
        contentContainerStyle={{
          padding: spacing[6],
          gap: spacing[6],
          paddingBottom: spacing[12],
        }}
      >
        <StepHeader
          step={1}
          total={4}
          title="Vibe Detection"
          subtitle="Upload 3–10 outfit photos you love. We'll identify your unique aesthetic."
          emoji="✨"
        />

        {/* Image grid */}
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: spacing[2],
          }}
        >
          {images.map((img, index) => (
            <Animated.View
              key={img.uri}
              entering={FadeInUp.delay(index * 50).springify()}
              style={{
                width: "31%",
                aspectRatio: 1,
                borderRadius: borderRadius.cartoon,
                overflow: "hidden",
                borderWidth: 2,
                borderColor: colors.cartoonCardBorder,
              }}
            >
              <Image
                source={{ uri: img.uri }}
                style={{ width: "100%", height: "100%" }}
                resizeMode="cover"
              />
              <Pressable
                onPress={() => removeImage(index)}
                style={{
                  position: "absolute",
                  top: 4,
                  right: 4,
                  backgroundColor: "rgba(0,0,0,0.6)",
                  borderRadius: borderRadius.full,
                  width: 22,
                  height: 22,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <ThemedText
                  style={{ fontSize: 12, color: "#FFF", lineHeight: 14 }}
                >
                  ✕
                </ThemedText>
              </Pressable>
            </Animated.View>
          ))}

          {/* Add photo button */}
          {images.length < 10 && (
            <Pressable
              onPress={pickImages}
              style={{
                width: "31%",
                aspectRatio: 1,
                borderRadius: borderRadius.cartoon,
                borderWidth: 2,
                borderColor: colors.accent,
                borderStyle: "dashed",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: colors.backgroundSecondary,
              }}
            >
              <ThemedText style={{ fontSize: 28 }}>+</ThemedText>
              <ThemedText variant="caption" center>
                Add photo
              </ThemedText>
            </Pressable>
          )}
        </View>

        <ThemedText variant="caption" muted center>
          {images.length}/10 photos selected • minimum 3 required
        </ThemedText>

        {/* Analyze button */}
        {!vibeResult && (
          <Button
            label={isAnalyzing ? "Analyzing your vibe..." : "Analyze My Vibe ✨"}
            onPress={analyzeVibe}
            disabled={images.length < 3 || isAnalyzing}
            loading={isAnalyzing}
            fullWidth
            size="lg"
          />
        )}

        {/* Vibe result card */}
        {vibeResult && (
          <Animated.View entering={FadeInUp.springify()}>
            <Card variant="cartoon" padding="lg">
              <View style={{ gap: spacing[4] }}>
                <View style={{ alignItems: "center", gap: spacing[2] }}>
                  <ThemedText style={{ fontSize: 32 }}>
                    {theme.decorative.sparkleEmoji}
                  </ThemedText>
                  <ThemedText variant="h2" center>
                    Your vibe is...
                  </ThemedText>
                  <ThemedText
                    variant="display"
                    center
                    color={colors.accent}
                    style={{ fontSize: 26 }}
                  >
                    {vibeResult.aestheticLabel}
                  </ThemedText>
                </View>

                <ThemeDivider />

                {/* Color palette */}
                <View style={{ gap: spacing[2] }}>
                  <ThemedText variant="label">Your palette</ThemedText>
                  <View
                    style={{ flexDirection: "row", gap: spacing[2], flexWrap: "wrap" }}
                  >
                    {vibeResult.colorPalette.slice(0, 6).map((hex) => (
                      <View
                        key={hex}
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: borderRadius.full,
                          backgroundColor: hex,
                          borderWidth: 2,
                          borderColor: colors.border,
                        }}
                      />
                    ))}
                  </View>
                </View>

                {/* Keywords */}
                <View style={{ gap: spacing[2] }}>
                  <ThemedText variant="label">Aesthetic keywords</ThemedText>
                  <View
                    style={{
                      flexDirection: "row",
                      flexWrap: "wrap",
                      gap: spacing[2],
                    }}
                  >
                    {vibeResult.keywords.map((kw) => (
                      <View
                        key={kw}
                        style={{
                          backgroundColor: colors.accentLight,
                          paddingHorizontal: spacing[3],
                          paddingVertical: spacing[1],
                          borderRadius: borderRadius.full,
                        }}
                      >
                        <ThemedText
                          variant="tag"
                          color={colors.accentDark}
                        >
                          {kw}
                        </ThemedText>
                      </View>
                    ))}
                  </View>
                </View>

                {/* Formality */}
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                  }}
                >
                  <ThemedText variant="body" muted>
                    Formality
                  </ThemedText>
                  <ThemedText variant="body" bold style={{ textTransform: "capitalize" }}>
                    {vibeResult.formality}
                  </ThemedText>
                </View>
              </View>
            </Card>
          </Animated.View>
        )}

        {/* Actions */}
        <View style={{ gap: spacing[3] }}>
          <Button
            label={vibeResult ? "Love it! Continue →" : "Skip for now"}
            onPress={handleContinue}
            variant={vibeResult ? "primary" : "ghost"}
            fullWidth
            size="lg"
          />
          {!vibeResult && (
            <Button
              label="Skip for now"
              onPress={handleSkip}
              variant="ghost"
              fullWidth
              size="md"
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
