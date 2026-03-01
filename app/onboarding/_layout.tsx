import { Stack } from "expo-router";
import { useTheme } from "@/hooks/useTheme";

export default function OnboardingLayout() {
  const theme = useTheme();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.background },
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="vibe-detection" />
      <Stack.Screen name="social-connect" />
      <Stack.Screen name="theme-settings" />
    </Stack>
  );
}
