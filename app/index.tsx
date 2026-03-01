import { Redirect } from "expo-router";
import { useUser } from "@/context/UserContext";
import { View, ActivityIndicator } from "react-native";
import { useTheme } from "@/hooks/useTheme";

/** Root route — redirects to onboarding or main tabs based on onboarding state. */
export default function Index() {
  const { profile, isLoaded } = useUser();
  const theme = useTheme();

  if (!isLoaded) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: theme.colors.background,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <ActivityIndicator color={theme.colors.accent} size="large" />
      </View>
    );
  }

  if (profile.onboardingComplete) {
    return <Redirect href="/(tabs)" />;
  }

  return <Redirect href="/onboarding" />;
}
