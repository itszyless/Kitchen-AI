import { View } from "react-native";
import { router } from "expo-router";
import { ChevronRight, Sparkles } from "lucide-react-native";
import { useTheme } from "@/theme/useTheme";
import { IconTile, Row, T, Tap } from "./ui";

/** Quiet entry to the Plus page. */
export function PlusCard({ member }: { member: boolean }) {
  const c = useTheme();
  const fg = c.onPrimary;
  return (
    <Tap
      onPress={() => router.push("/plus")}
      style={{ borderRadius: 24, padding: 18, backgroundColor: c.primary }}
    >
      <Row style={{ gap: 14 }}>
        <IconTile
          icon={Sparkles}
          color={fg}
          background={c.dark ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.16)"}
        />
        <View style={{ flex: 1, gap: 2 }}>
          <T bold size={17} style={{ color: fg }}>
            Kitchen AI Plus
          </T>
          <T size={14} style={{ color: fg, opacity: 0.72 }}>
            {member
              ? "What’s included"
              : "Scan your fridge and get smarter swaps"}
          </T>
        </View>
        <ChevronRight size={20} color={fg} />
      </Row>
    </Tap>
  );
}
