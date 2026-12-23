import { useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import { Image } from "expo-image";
import { Camera } from "lucide-react-native";
import { AppIcon } from "@/components/app-icon";
import { useCook } from "@/state/store";
import { useAuth } from "@/services/supabase/AuthProvider";
import { useTheme } from "@/theme/useTheme";
import { pickAvatar } from "@/services/avatar";

/** Tappable profile photo. A photo picked here stays on this device. */
export function ProfileAvatar({ size = 78 }: { size?: number }) {
  const c = useTheme();
  const { session } = useAuth();
  const local = useCook((s) => s.preferences.avatar);
  const update = useCook((s) => s.updatePreferences);
  const [busy, setBusy] = useState(false);
  const remote = session?.user.user_metadata?.avatar_url;
  const uri =
    local ||
    (typeof remote === "string" && remote.startsWith("https://")
      ? remote
      : undefined);
  const change = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const avatar = await pickAvatar();
      if (avatar) update({ avatar });
    } catch {
      // Picker closed or the photo could not be read; keep the old one.
    } finally {
      setBusy(false);
    }
  };
  const badge = Math.round(size * 0.34);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Change profile photo"
      onPress={() => void change()}
      style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
    >
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          overflow: "hidden",
          backgroundColor: c.soft,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {uri ? (
          <Image
            source={{ uri }}
            style={{ width: size, height: size }}
            transition={200}
          />
        ) : (
          <AppIcon name="profile" size={size * 0.49} filled />
        )}
        {busy ? (
          <View
            style={{
              position: "absolute",
              inset: 0,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "rgba(0,0,0,0.3)",
            }}
          >
            <ActivityIndicator color="#FFFFFF" />
          </View>
        ) : null}
      </View>
      <View
        style={{
          position: "absolute",
          right: -2,
          bottom: -2,
          width: badge,
          height: badge,
          borderRadius: badge / 2,
          backgroundColor: c.primary,
          borderWidth: 2.5,
          borderColor: c.surface,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Camera size={badge * 0.5} color={c.onPrimary} strokeWidth={2.4} />
      </View>
    </Pressable>
  );
}
