import * as Native from "expo-haptics";
import { Platform } from "react-native";
import { useCook } from "@/state/store";

// One entry point for every haptic in the app.
//
// On Android the expo-haptics feedback functions drive the vibration motor
// directly with a waveform. That ignores the phone's "touch vibration"
// setting, and on some Samsung motors it is clearly audible, so fast repeats
// (a scrolling ruler, a slider) sound like a buzzing that does not stop.
// Here Android uses View.performHapticFeedback instead, which follows the
// system setting, and every call is throttled. The in-app switch in
// Settings turns all of it off.

export const NotificationFeedbackType = Native.NotificationFeedbackType;
export const ImpactFeedbackStyle = Native.ImpactFeedbackStyle;

const MIN_GAP = Platform.OS === "android" ? 90 : 35;
let last = 0;

function allowed() {
  if (Platform.OS === "web") return false;
  if (useCook.getState().preferences.hapticsEnabled === false) return false;
  const now = performance.now();
  if (now - last < MIN_GAP) return false;
  last = now;
  return true;
}

const android = (type: Native.AndroidHaptics) =>
  Native.performAndroidHapticsAsync(type);

export async function selectionAsync() {
  if (!allowed()) return;
  if (Platform.OS === "android")
    return android(Native.AndroidHaptics.Segment_Tick);
  return Native.selectionAsync();
}

export async function impactAsync(style = ImpactFeedbackStyle.Medium) {
  if (!allowed()) return;
  if (Platform.OS === "android")
    return android(
      style === ImpactFeedbackStyle.Light || style === ImpactFeedbackStyle.Soft
        ? Native.AndroidHaptics.Clock_Tick
        : Native.AndroidHaptics.Context_Click,
    );
  return Native.impactAsync(style);
}

export async function notificationAsync(
  type = NotificationFeedbackType.Success,
) {
  if (!allowed()) return;
  if (Platform.OS === "android")
    return android(
      type === NotificationFeedbackType.Success
        ? Native.AndroidHaptics.Confirm
        : Native.AndroidHaptics.Reject,
    );
  return Native.notificationAsync(type);
}
