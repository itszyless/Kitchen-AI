import { useEffect, useState } from "react";
import { View } from "react-native";
import { SvgXml } from "react-native-svg";
import { useTheme } from "@/theme/useTheme";

type Flags = Record<string, string | undefined>;
// All flags together are large, so they load the first time one is shown.
let flags: Flags | null = null;
let loading: Promise<Flags> | null = null;
const loadFlags = () =>
  (loading ??= import("country-flag-icons/string/3x2").then(
    (all) => (flags = all as unknown as Flags),
    (error) => {
      loading = null;
      throw error;
    },
  ));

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
  const [svgs, setSvgs] = useState(flags);
  useEffect(() => {
    if (svgs) return;
    let active = true;
    loadFlags().then(
      (all) => {
        if (active) setSvgs(all);
      },
      () => {
        // Offline: the empty frame stays; the country name is always shown.
      },
    );
    return () => {
      active = false;
    };
  }, [svgs]);
  const xml = svgs && code ? svgs[code.toUpperCase()] : undefined;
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
