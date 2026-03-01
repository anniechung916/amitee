/**
 * Onboarding Step 1 — Body Scan
 * Captures body measurements via ARKit/ARCore camera scan or manual input.
 * Sends to Nano Banana API to create a persistent AI body model.
 */
import React, { useState } from "react";
import {
  View,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useTheme } from "@/hooks/useTheme";
import { useUser, BodyMeasurements } from "@/context/UserContext";
import { ThemedText } from "@/components/ui/ThemedText";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { StepHeader } from "@/components/onboarding/StepHeader";
import { API_BASE_URL } from "@/constants/config";

type InputMode = "scan" | "manual";

const MEASUREMENT_FIELDS: {
  key: keyof BodyMeasurements;
  label: string;
  unit: string;
  placeholder: string;
}[] = [
  { key: "height", label: "Height", unit: "cm", placeholder: "170" },
  { key: "shoulderWidth", label: "Shoulder Width", unit: "cm", placeholder: "42" },
  { key: "bust", label: "Bust", unit: "cm", placeholder: "86" },
  { key: "waist", label: "Waist", unit: "cm", placeholder: "68" },
  { key: "hips", label: "Hips", unit: "cm", placeholder: "94" },
  { key: "inseam", label: "Inseam", unit: "cm", placeholder: "76" },
  { key: "armLength", label: "Arm Length", unit: "cm", placeholder: "58" },
];

export default function BodyScanScreen() {
  const theme = useTheme();
  const { colors, spacing, borderRadius } = theme;
  const { updateMeasurements, updateProfile } = useUser();

  const [inputMode, setInputMode] = useState<InputMode>("scan");
  const [measurements, setMeasurements] = useState<Partial<BodyMeasurements>>({});
  const [isScanning, setIsScanning] = useState(false);
  const [scanComplete, setScanComplete] = useState(false);
  const [isCreatingModel, setIsCreatingModel] = useState(false);

  const handleScanStart = async () => {
    setIsScanning(true);
    // TODO: Launch ARKit/ARCore camera session
    // For now simulate a 3-second scan
    setTimeout(() => {
      setIsScanning(false);
      setScanComplete(true);
      setMeasurements({
        height: 168,
        shoulderWidth: 41,
        bust: 87,
        waist: 69,
        hips: 95,
        inseam: 77,
        armLength: 59,
      });
    }, 3000);
  };

  const handleMeasurementChange = (
    key: keyof BodyMeasurements,
    value: string
  ) => {
    const parsed = parseFloat(value);
    setMeasurements((prev) => ({
      ...prev,
      [key]: isNaN(parsed) ? undefined : parsed,
    }));
  };

  const handleContinue = async () => {
    const required: (keyof BodyMeasurements)[] = ["height", "bust", "waist", "hips"];
    const missing = required.filter((k) => !measurements[k]);
    if (missing.length > 0) {
      Alert.alert(
        "Missing measurements",
        `Please fill in: ${missing.join(", ")}`
      );
      return;
    }

    setIsCreatingModel(true);
    try {
      // Call backend → Nano Banana API to create AI body model
      const res = await fetch(`${API_BASE_URL}/api/body-model/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ measurements }),
      });

      if (res.ok) {
        const { modelId } = await res.json();
        await updateMeasurements({ ...measurements, nanaBananaModelId: modelId });
      } else {
        // Store measurements even if model creation fails
        await updateMeasurements(measurements);
      }

      await updateProfile({ onboardingStep: 1 });
      router.push("/onboarding/vibe-detection");
    } catch {
      // Network error — still save locally and continue
      await updateMeasurements(measurements);
      await updateProfile({ onboardingStep: 1 });
      router.push("/onboarding/vibe-detection");
    } finally {
      setIsCreatingModel(false);
    }
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.background }}
      edges={["top"]}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={{
            padding: spacing[6],
            gap: spacing[6],
            paddingBottom: spacing[12],
          }}
          keyboardShouldPersistTaps="handled"
        >
          <StepHeader
            step={0}
            total={4}
            title="Body Scan"
            subtitle="We'll create your personal AI body model for virtual try-ons"
            emoji="📏"
          />

          {/* Mode toggle */}
          <Card variant="flat" padding="none">
            <View style={{ flexDirection: "row" }}>
              {(["scan", "manual"] as InputMode[]).map((mode) => (
                <Pressable
                  key={mode}
                  onPress={() => setInputMode(mode)}
                  style={{
                    flex: 1,
                    paddingVertical: spacing[3],
                    alignItems: "center",
                    backgroundColor:
                      inputMode === mode ? colors.accent : "transparent",
                    borderRadius: borderRadius.lg,
                  }}
                >
                  <ThemedText
                    variant="button"
                    style={{
                      color:
                        inputMode === mode
                          ? colors.buttonPrimaryText
                          : colors.textSecondary,
                      fontSize: 14,
                    }}
                  >
                    {mode === "scan" ? "📸 Camera Scan" : "✍️ Enter Manually"}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
          </Card>

          {/* Camera scan mode */}
          {inputMode === "scan" && (
            <Card variant="cartoon" padding="lg">
              <View style={{ gap: spacing[4], alignItems: "center" }}>
                {/* Scan preview placeholder */}
                <View
                  style={{
                    width: "100%",
                    aspectRatio: 9 / 16,
                    maxHeight: 300,
                    backgroundColor: colors.backgroundSecondary,
                    borderRadius: borderRadius.xl,
                    alignItems: "center",
                    justifyContent: "center",
                    overflow: "hidden",
                  }}
                >
                  {isScanning ? (
                    <View style={{ gap: spacing[4], alignItems: "center" }}>
                      <ActivityIndicator color={colors.accent} size="large" />
                      <ThemedText variant="body" muted center>
                        Scanning your body...{"\n"}
                        Please stand still and rotate slowly 360°
                      </ThemedText>
                    </View>
                  ) : scanComplete ? (
                    <View style={{ gap: spacing[2], alignItems: "center" }}>
                      <ThemedText
                        style={{ fontSize: 48 }}
                      >
                        ✅
                      </ThemedText>
                      <ThemedText variant="body" center color={colors.success}>
                        Scan complete!
                      </ThemedText>
                    </View>
                  ) : (
                    <View style={{ gap: spacing[2], alignItems: "center" }}>
                      <ThemedText style={{ fontSize: 48 }}>🤳</ThemedText>
                      <ThemedText variant="body" muted center>
                        Stand 2m from camera
                      </ThemedText>
                    </View>
                  )}
                </View>

                {!scanComplete && !isScanning && (
                  <Button
                    label="Start 360° Scan"
                    onPress={handleScanStart}
                    fullWidth
                    size="lg"
                  />
                )}

                {scanComplete && (
                  <View style={{ width: "100%", gap: spacing[3] }}>
                    <ThemedText variant="h3">Detected measurements:</ThemedText>
                    {MEASUREMENT_FIELDS.map(({ key, label, unit }) =>
                      measurements[key] ? (
                        <View
                          key={key}
                          style={{
                            flexDirection: "row",
                            justifyContent: "space-between",
                          }}
                        >
                          <ThemedText variant="body" muted>
                            {label}
                          </ThemedText>
                          <ThemedText variant="body" bold>
                            {measurements[key]} {unit}
                          </ThemedText>
                        </View>
                      ) : null
                    )}
                  </View>
                )}
              </View>
            </Card>
          )}

          {/* Manual input mode */}
          {inputMode === "manual" && (
            <Card variant="cartoon" padding="md">
              <View style={{ gap: spacing[4] }}>
                <ThemedText variant="body" muted>
                  Enter your measurements below. Use a soft measuring tape and
                  measure at the fullest point for each.
                </ThemedText>
                {MEASUREMENT_FIELDS.map(({ key, label, unit, placeholder }) => (
                  <Input
                    key={key}
                    label={`${label} (${unit})`}
                    placeholder={placeholder}
                    keyboardType="decimal-pad"
                    value={measurements[key]?.toString() ?? ""}
                    onChangeText={(v) => handleMeasurementChange(key, v)}
                  />
                ))}
              </View>
            </Card>
          )}

          {/* Privacy note */}
          <Card variant="flat" padding="sm">
            <ThemedText variant="caption" center>
              🔒 Your body data is stored privately and never shared. Used only
              for virtual try-on generation.
            </ThemedText>
          </Card>

          {/* CTA */}
          <Button
            label={isCreatingModel ? "Creating your body model..." : "Continue →"}
            onPress={handleContinue}
            disabled={isCreatingModel}
            loading={isCreatingModel}
            fullWidth
            size="lg"
            style={{ marginTop: spacing[2] }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
