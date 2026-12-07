import { Text, View } from "react-native";
import Svg, { Circle, Ellipse, G, Path } from "react-native-svg";
import { useTheme } from "@/theme/useTheme";

/** Kitchen AI "Plan Ring" mark: a progress ring around a fork and spoon. */
export function BrandMark({
  size = 32,
  light,
}: {
  size?: number;
  light?: boolean;
}) {
  const c = useTheme();
  const onDark = light ?? c.dark;
  const ink = onDark ? "#FFFFFF" : "#111113";
  const track = onDark ? "#3A3A40" : "#E4E4E8";
  return (
    <Svg width={size} height={size} viewBox="12 12 76 76">
      <Circle
        cx={50}
        cy={50}
        r={31}
        fill="none"
        stroke={track}
        strokeWidth={8}
      />
      <Path
        d="M50 19 A31 31 0 1 1 19 50"
        fill="none"
        stroke={ink}
        strokeWidth={8}
        strokeLinecap="round"
      />
      <G stroke={ink} strokeWidth={3.6} strokeLinecap="round" fill="none">
        <Path d="M43 36 V48 Q43 53 47 53 M47 36 V53 M51 36 V48 Q51 53 47 53 M47 53 V65" />
        <Path d="M58 46 V65" />
      </G>
      <Ellipse cx={58} cy={42} rx={4.6} ry={6.5} fill={ink} />
    </Svg>
  );
}

/** Mark plus wordmark. `width` keeps the old API: the lockup scales to fit it. */
export function Brand({
  width = 160,
  light,
}: {
  width?: number;
  light?: boolean;
}) {
  const c = useTheme();
  const onDark = light ?? c.dark;
  const height = Math.round(width * 0.2);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Kitchen AI"
      style={{ flexDirection: "row", alignItems: "center", gap: height * 0.28 }}
    >
      <BrandMark size={height} light={onDark} />
      <Text
        style={{
          fontFamily: "SFBold",
          fontSize: Math.round(height * 0.82),
          color: onDark ? "#FFFFFF" : "#111113",
          letterSpacing: -height * 0.03,
          lineHeight: Math.round(height * 1.05),
        }}
      >
        Kitchen AI
      </Text>
    </View>
  );
}
