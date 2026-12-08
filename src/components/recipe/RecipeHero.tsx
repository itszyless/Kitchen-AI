import { Pressable, Share, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, Bookmark, Share2, LucideIcon } from "lucide-react-native";
import { SkeletonImage } from "@/components/Skeleton";
import { Row } from "@/components/ui";
import { goBack } from "@/lib/nav";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";

/** Full-bleed photo with back, share and save buttons floating on top. */
export function RecipeHero({
  id,
  image,
  title,
  height = 340,
  saveable = true,
}: {
  id: string;
  image?: string;
  title: string;
  height?: number;
  /** Hide the bookmark for recipes kept elsewhere, such as AI recipes. */
  saveable?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const saved = useCook((s) => s.saved.includes(id));
  const toggle = useCook((s) => s.toggleSaved);
  return (
    <View style={{ marginHorizontal: -20 }}>
      <SkeletonImage source={image} contentFit="cover" style={{ width: "100%", height }} />
      <Row
        style={{
          position: "absolute",
          top: Math.max(insets.top, 16),
          left: 16,
          right: 16,
          justifyContent: "space-between",
        }}
      >
        <PhotoButton icon={ArrowLeft} label="Go back" onPress={goBack} />
        <Row style={{ gap: 10 }}>
          <PhotoButton
            icon={Share2}
            label="Share recipe"
            onPress={() =>
              void Share.share({ message: `${title}. From Kitchen AI.` }).catch(() => {})
            }
          />
          {saveable ? (
          <PhotoButton
            icon={Bookmark}
            active={saved}
            label={saved ? "Unsave recipe" : "Save recipe"}
            onPress={() => toggle(id)}
          />
          ) : null}
        </Row>
      </Row>
    </View>
  );
}

export function PhotoButton({
  icon: Icon,
  label,
  onPress,
  active = false,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  active?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: "rgba(0,0,0,0.42)",
        alignItems: "center",
        justifyContent: "center",
        opacity: pressed ? 0.7 : 1,
        transform: [{ scale: pressed ? 0.94 : 1 }],
      })}
    >
      <Icon size={21} color="#FFFFFF" fill={active ? "#FFFFFF" : "none"} strokeWidth={2} />
    </Pressable>
  );
}

/** Rounded sheet that overlaps the hero photo. */
export function RecipeSheet({ children }: { children: React.ReactNode }) {
  return <SheetView>{children}</SheetView>;
}
function SheetView({ children }: { children: React.ReactNode }) {
  const c = useTheme();
  return (
    <View
      style={{
        marginHorizontal: -20,
        marginTop: -50,
        paddingHorizontal: 20,
        paddingTop: 24,
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        backgroundColor: c.bg,
        gap: 16,
      }}
    >
      {children}
    </View>
  );
}
