import { View } from "react-native";
import { SvgXml } from "react-native-svg";
import * as flags from "country-flag-icons/string/3x2";
import { useTheme } from "@/theme/useTheme";

const svgs = flags as unknown as Record<string, string | undefined>;

/**
 * A real flag image (3:2) for an ISO country code. Emoji flags are not drawn
 * on Windows, which shows letters such as "AT" instead.
 */
export function CountryFlag({
  code,
  width = 24,
}: {
  code?: string;
  width?: number;
}) {
  const c = useTheme();
  const xml = code ? svgs[code.toUpperCase()] : undefined;
  const height = Math.round((width * 2) / 3);
  return (
    <View
      accessible={false}
      style={{
        width,
        height,
        borderRadius: 4,
        overflow: "hidden",
        borderWidth: 0.5,
        borderColor: c.border,
        backgroundColor: c.soft,
      }}
    >
      {xml ? <SvgXml xml={xml} width={width} height={height} /> : null}
    </View>
  );
}
