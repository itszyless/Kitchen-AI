import { View } from "react-native";
import { Timer } from "lucide-react-native";
import { Row, T } from "@/components/ui";
import type { CookStep } from "@/domain/cook-recipe";
import { useTheme } from "@/theme/useTheme";

const fmt = (s: number) =>
  s >= 3600
    ? `${Math.round((s / 3600) * 10) / 10} h`
    : `${Math.max(1, Math.round(s / 60))} min`;

/** The method at a glance: short step titles and timers, not the full text. */
export function StepsPeek({
  steps,
  original,
}: {
  steps: CookStep[];
  original?: boolean;
}) {
  const c = useTheme();
  return (
    <View style={{ gap: 0 }}>
      {steps.map((s, n) => (
        <Row key={n} style={{ gap: 14, alignItems: "flex-start" }}>
          <View style={{ alignItems: "center", alignSelf: "stretch" }}>
            <View
              style={{
                width: 30,
                height: 30,
                borderRadius: 15,
                backgroundColor: c.surface,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <T bold size={13} original>
                {String(n + 1)}
              </T>
            </View>
            {n < steps.length - 1 ? (
              <View
                style={{
                  width: 2,
                  flex: 1,
                  minHeight: 14,
                  backgroundColor: c.border,
                }}
              />
            ) : null}
          </View>
          <Row style={{ flex: 1, gap: 8, paddingTop: 5, paddingBottom: 16 }}>
            <T original={original} style={{ flex: 1 }} numberOfLines={2}>
              {s.title}
            </T>
            {s.seconds ? (
              <Row style={{ gap: 4 }}>
                <Timer size={14} color={c.muted} />
                <T muted size={13} original>
                  {fmt(s.seconds)}
                </T>
              </Row>
            ) : null}
          </Row>
        </Row>
      ))}
    </View>
  );
}
