import { useState } from "react";
import { View } from "react-native";
import { Image } from "expo-image";
import { Link2, Heart, Check } from "lucide-react-native";
import appIcon from "../../assets/images/brand/icon-light.png";
import { Screen, Back, T, Row, Button } from "@/components/ui";
import { healthName, requestHealth } from "@/services/health";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";
import { goBack } from "@/lib/nav";

/** Health connection screen reachable from Home and Settings. */
export default function HealthConnect() {
  const c = useTheme();
  const setHealthRequested = useCook((s) => s.setHealthRequested);
  const [message, setMessage] = useState("");
  return (
    <Screen
      style={{ flexGrow: 1, gap: 24 }}
      footer={
        <Button
          label={message ? "Done" : "Connect"}
          onPress={async () => {
            if (message) return goBack();
            setHealthRequested(true);
            const status = await requestHealth();
            if (status.available) goBack();
            else setMessage(status.reason);
          }}
        />
      }
    >
      <Back title={healthName} />
      <View style={{ flexGrow: 1, justifyContent: "center", gap: 28 }}>
        <Row style={{ justifyContent: "center", gap: 16 }}>
          <Image
            source={appIcon}
            style={{
              width: 96,
              height: 96,
              borderRadius: 24,
              borderWidth: 1.5,
              borderColor: c.border,
            }}
          />
          <Link2 size={30} color={c.muted} />
          <View
            style={{
              width: 96,
              height: 96,
              borderRadius: 24,
              borderWidth: 1.5,
              borderColor: c.border,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Heart size={46} color="#FF375F" fill="#FF375F" />
          </View>
        </Row>
        <T bold size={30} style={{ textAlign: "center" }}>
          {`Connect ${healthName}`}
        </T>
        <View style={{ gap: 16 }}>
          {[
            "Save the meals you log with calories and protein",
            "See calories burned next to what you’ve eaten",
            "Keep your goal in step with your latest weight",
          ].map((line) => (
            <Row key={line} style={{ gap: 14 }}>
              <View
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 15,
                  backgroundColor: c.primary,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Check size={17} color={c.onPrimary} strokeWidth={3} />
              </View>
              <T size={16} style={{ flex: 1 }}>
                {line}
              </T>
            </Row>
          ))}
        </View>
        <T muted size={13} style={{ textAlign: "center" }}>
          {message ||
            `You choose exactly what to share in the ${healthName} prompt.`}
        </T>
      </View>
    </Screen>
  );
}
