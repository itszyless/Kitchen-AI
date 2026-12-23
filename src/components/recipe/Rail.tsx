import { PropsWithChildren } from "react";
import { ScrollView } from "react-native";

/** Horizontal row that bleeds to the page edges. */
export function Rail({
  children,
  gap = 14,
}: PropsWithChildren<{ gap?: number }>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -20, marginVertical: -12, flexGrow: 0 }}
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingVertical: 12,
        gap,
      }}
    >
      {children}
    </ScrollView>
  );
}
