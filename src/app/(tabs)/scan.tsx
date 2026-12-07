import { Redirect, useLocalSearchParams } from "expo-router";

/** The scan tab opens the camera straight away. */
export default function Scan() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  return (
    <Redirect href={{ pathname: "/capture", params: mode ? { mode } : {} }} />
  );
}
