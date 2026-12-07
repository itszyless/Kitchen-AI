import Svg, { Path } from "react-native-svg";

/** Scalloped seal with a white check, drawn as vectors so the check always shows. */
export function VerifiedBadge({
  size = 20,
  color = "#198CCD",
}: {
  size?: number;
  color?: string;
}) {
  const points = 12;
  let d = "";
  for (let i = 0; i < points * 2; i++) {
    const a = (Math.PI * i) / points - Math.PI / 2;
    const r = i % 2 === 0 ? 11.5 : 9.6;
    d += `${i ? "L" : "M"}${(12 + r * Math.cos(a)).toFixed(2)} ${(12 + r * Math.sin(a)).toFixed(2)}`;
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={d + "Z"}
        fill={color}
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <Path
        d="M7.6 12.3l3 3 5.8-6.2"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={2.3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
