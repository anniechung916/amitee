import { ExpoConfig, ConfigContext } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "Amifée",
  slug: "amifee",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  scheme: "amifee",
  userInterfaceStyle: "automatic",
  splash: {
    image: "./assets/images/splash.png",
    resizeMode: "contain",
    backgroundColor: "#FFB6C1",
  },
  ios: {
    supportsTablet: false,
    bundleIdentifier: "com.amifee.app",
    infoPlist: {
      NSCameraUsageDescription:
        "Amifée needs camera access for body scanning and outfit photos.",
      NSPhotoLibraryUsageDescription:
        "Amifée needs photo access to add items to your digital closet.",
      NSLocationWhenInUseUsageDescription:
        "Amifée uses your location for weather-aware outfit suggestions.",
    },
    config: {
      usesNonExemptEncryption: false,
    },
  },
  android: {
    adaptiveIcon: {
      foregroundImage: "./assets/images/adaptive-icon.png",
      backgroundColor: "#FFB6C1",
    },
    package: "com.amifee.app",
    permissions: [
      "CAMERA",
      "READ_EXTERNAL_STORAGE",
      "WRITE_EXTERNAL_STORAGE",
      "ACCESS_FINE_LOCATION",
      "ACCESS_COARSE_LOCATION",
      "INTERNET",
    ],
  },
  web: {
    bundler: "metro",
    output: "static",
    favicon: "./assets/images/favicon.png",
  },
  plugins: [
    "expo-router",
    "expo-font",
    [
      "expo-camera",
      {
        cameraPermission:
          "Amifée needs camera access for body scanning and closet photos.",
      },
    ],
    [
      "expo-image-picker",
      {
        photosPermission:
          "Amifée needs photo access to add items to your closet.",
      },
    ],
    [
      "expo-location",
      {
        locationWhenInUsePermission:
          "Amifée uses your location for weather-aware outfit planning.",
      },
    ],
    [
      "expo-notifications",
      {
        icon: "./assets/images/notification-icon.png",
        color: "#FF69B4",
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    router: {
      origin: false,
    },
    eas: {
      projectId: "your-eas-project-id",
    },
  },
});
