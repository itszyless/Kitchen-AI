import { Pressable, View } from "react-native";
import { ChevronRight, Package } from "lucide-react-native";
import type { SearchProduct } from "@/services/products/search";
import { useTheme } from "@/theme/useTheme";
import { SkeletonImage } from "./Skeleton";
import { T } from "./ui";

/** A packaged food with its photo, brand, size and calories per 100 g. */
export function ProductRow({
  item,
  onPress,
  right,
}: {
  item: SearchProduct;
  onPress: () => void;
  right?: React.ReactNode;
}) {
  const c = useTheme();
  const kcal = item.nutriments?.["energy-kcal_100g"];
  const meta = [
    item.brands,
    item.quantity,
    kcal !== undefined ? `${Math.round(kcal)} kcal / 100 g` : "",
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[item.product_name, meta].join(", ")}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderColor: c.border,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View
        style={{
          width: 60,
          height: 64,
          borderRadius: 14,
          backgroundColor: "#FFFFFF",
          borderWidth: 1,
          borderColor: c.border,
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        {item.image_front_small_url?.startsWith("https://") ? (
          <SkeletonImage
            source={item.image_front_small_url}
            contentFit="contain"
            style={{ width: 54, height: 58 }}
            radius={8}
          />
        ) : (
          <Package color="#9A9AA0" size={26} />
        )}
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <T bold size={15} numberOfLines={2} original>
          {item.product_name}
        </T>
        <T muted size={13} numberOfLines={1} original>
          {meta}
        </T>
      </View>
      {right ?? <ChevronRight size={20} color={c.muted} />}
    </Pressable>
  );
}
