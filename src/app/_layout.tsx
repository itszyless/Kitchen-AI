import { needsSocialUsername } from "@/domain/account";
import { fonts } from "@/theme/fonts";
import { useLanguage } from "@/i18n";
import { loadLibrary } from "@/state/library";
import { useFonts } from "expo-font";
import { LaunchScreen } from "@/components/LaunchScreen";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Stack, usePathname } from "expo-router";
import { useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useTheme } from "@/theme/useTheme";
import { useCook } from "@/state/store";
import { T } from "@/components/ui";
import { Platform, View } from "react-native";
import { AuthProvider, useAuth } from "@/services/supabase/AuthProvider";
import { disableKitchenNotifications } from "@/services/timer-notifications";
export { ErrorBoundary } from "@/components/ErrorScreen";
export default function Root() {
  const c = useTheme();
  const error = useCook((s) => s.storageError);
  // Timer alerts belong to a cooking session that no longer exists after a
  // restart, so clear any that are still queued instead of letting them ring.
  useEffect(() => {
    void disableKitchenNotifications().catch(() => {});
  }, []);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthProvider>
          <StatusBar style={c.dark ? "light" : "dark"} />
          {error ? (
            <View style={{ padding: 12, backgroundColor: c.soft }}>
              <T>
                Device storage is unavailable. Changes may not survive closing
                Kitchen AI.
              </T>
            </View>
          ) : null}
          <Routes />
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Routes() {
  const [fontsLoaded, fontError] = useFonts(fonts);
  const language = useLanguage((s) => s.ready);
  const c = useTheme();
  const { session, ready } = useAuth();
  const onboarded = useCook((s) => s.onboarded);
  const hydrated = useCook((s) => s.hydrated);
  const pathname = usePathname();
  // A slow font download never holds the web app back for long.
  const [fontTimeout, setFontTimeout] = useState(false);
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const timer = setTimeout(() => setFontTimeout(true), 1200);
    return () => clearTimeout(timer);
  }, []);
  // The library is its own download: fetch it once the first screen is up.
  useEffect(() => {
    if (!onboarded || !hydrated) return;
    const timer = setTimeout(() => void loadLibrary(), 400);
    return () => clearTimeout(timer);
  }, [onboarded, hydrated]);
  // Browser chrome and overscroll areas follow the app theme.
  useEffect(() => {
    if (Platform.OS !== "web") return;
    document.documentElement.dataset.theme = c.dark ? "dark" : "light";
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", c.bg);
  }, [c]);
  // On web the previous screen gets aria-hidden while the pressed button
  // still has focus, which browsers block with a warning. Drop that focus.
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const active = globalThis.document?.activeElement as HTMLElement | null;
    active?.blur?.();
  }, [pathname]);
  return (
    <LaunchScreen
      ready={
        ready &&
        hydrated &&
        language &&
        (fontsLoaded || Boolean(fontError) || fontTimeout)
      }
    >
      <Stack
        initialRouteName={onboarded ? "(tabs)" : "onboarding"}
        screenOptions={{
          headerShown: false,
          animation: "slide_from_right",
          gestureEnabled: true,
          contentStyle: { backgroundColor: c.bg },
        }}
      >
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
        </Stack.Protected>
        <Stack.Screen name="auth" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="username" options={{ gestureEnabled: false }} />
        <Stack.Screen name="setup" />
        {/* Shared recipe links open for everyone, also before onboarding. */}
        <Stack.Screen name="library/[id]" />
        <Stack.Screen name="recipe/[id]" />
        <Stack.Protected
          guard={(!session || !needsSocialUsername(session.user)) && onboarded}
        >
          <Stack.Screen
            name="(tabs)"
            options={{ gestureEnabled: false, animation: "fade" }}
          />
          <Stack.Screen name="add" />
          <Stack.Screen name="barcode" />
          <Stack.Screen name="capture" />
          <Stack.Screen
            name="cook/[id]"
            options={{ gestureEnabled: false, fullScreenGestureEnabled: false }}
          />
          <Stack.Screen name="ai/[id]" />
          <Stack.Screen name="create" />
          <Stack.Screen name="products" />
          <Stack.Screen name="review" options={{ gestureEnabled: false }} />
          <Stack.Screen name="shopping" />
          <Stack.Screen name="log" />
          <Stack.Screen name="meal" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="diamonds" />
          <Stack.Screen name="edit-profile" />
          <Stack.Screen
            name="plus"
            options={{ presentation: "modal", animation: "slide_from_bottom" }}
          />
        </Stack.Protected>
      </Stack>
    </LaunchScreen>
  );
}
