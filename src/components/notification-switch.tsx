import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { Bell, BellOff } from "lucide-react-native";
import { useCook } from "@/state/store";
import {
  enableTimerNotifications,
  notificationPermission,
  disableKitchenNotifications,
  supportsTimerNotifications,
} from "@/services/timer-notifications";
import { ListRow, Toggle } from "./ui";
export function NotificationSwitch() {
  const desired = useCook((s) => s.preferences.notificationsEnabled);
  const update = useCook((s) => s.updatePreferences);
  const [granted, setGranted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    const refresh = () => {
      void notificationPermission()
        .then((value) => {
          if (active) setGranted(value);
        })
        .catch(() => {
          if (active) setGranted(false);
        });
    };
    refresh();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  const enabled = desired !== false && granted;
  const change = async (value: boolean) => {
    setBusy(true);
    setMessage("");
    try {
      if (value) {
        const allowed = await enableTimerNotifications();
        setGranted(allowed);
        update({ notificationsEnabled: allowed });
        if (!allowed)
          setMessage(
            "Allow notifications in your phone settings to turn this on.",
          );
      } else {
        update({ notificationsEnabled: false });
        await disableKitchenNotifications();
      }
    } catch {
      setMessage("Could not update notifications. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <ListRow
      icon={enabled ? Bell : BellOff}
      title="Notifications"
      body={
        message ||
        (supportsTimerNotifications
          ? "Alerts for cooking timers you start."
          : "Available in the iPhone and Android app.")
      }
      right={
        <Toggle
          label="Notifications"
          disabled={busy || !supportsTimerNotifications}
          value={enabled}
          onChange={(value) => void change(value)}
        />
      }
    />
  );
}
