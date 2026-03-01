/* eslint-disable */
import * as Router from 'expo-router';

export * from 'expo-router';

declare module 'expo-router' {
  export namespace ExpoRouter {
    export interface __routes<T extends string = string> extends Record<string, unknown> {
      StaticRoutes: `/` | `/(tabs)` | `/(tabs)/` | `/(tabs)/chat` | `/(tabs)/closet` | `/(tabs)/planner` | `/(tabs)/shop` | `/_sitemap` | `/add-item` | `/chat` | `/closet` | `/onboarding` | `/onboarding/` | `/onboarding/social-connect` | `/onboarding/theme-settings` | `/onboarding/vibe-detection` | `/planner` | `/settings` | `/shop` | `/trend-dna` | `/try-on-studio`;
      DynamicRoutes: `/edit-tags/${Router.SingleRoutePart<T>}` | `/item/${Router.SingleRoutePart<T>}`;
      DynamicRouteTemplate: `/edit-tags/[id]` | `/item/[id]`;
    }
  }
}
