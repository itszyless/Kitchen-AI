import { useEffect, useState } from "react";
import { Platform, Pressable, Share, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Bookmark,
  Check,
  LucideIcon,
  Share2,
} from "lucide-react-native";
import { SkeletonImage } from "@/components/Skeleton";
import { Row } from "@/components/ui";
import { useTranslate } from "@/i18n";
import { goBack } from "@/lib/nav";
import { photoFor } from "@/lib/photo";
import { useCook } from "@/state/store";

/** Recipe photo with back, share and save floating on top. */
export function RecipeHero({
  id,
  image,
  title,
  height = 360,
  radius = 0,
  saveable = true,
  children,
}: {
  id: string;
  image?: string;
  title: string;
  height?: number;
  radius?: number;
  /** Hide the bookmark for recipes kept elsewhere, such as AI recipes. */
  saveable?: boolean;
  /** Shown instead of a photo. */
  children?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const saved = useCook((s) => s.saved.includes(id));
  const toggle = useCook((s) => s.toggleSaved);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);
  const share = async () => {
    if (Platform.OS !== "web") {
      await Share.share({ message: `${title}. From Kitchen AI.` }).catch(
        () => {},
      );
      return;
    }
    // Phones have a share menu; other browsers copy the link instead.
    const url = window.location.href;
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ title, url }).catch(() => {});
      return;
    }
    await navigator.clipboard?.writeText(url).then(
      () => setCopied(true),
      () => {},
    );
  };
  return (
    <View style={{ height, borderRadius: radius, overflow: "hidden" }}>
      {children ?? (
        <SkeletonImage
          source={image ? photoFor(image, 1100) : undefined}
          contentFit="cover"
          style={{ width: "100%", height }}
        />
      )}
      <Row
        style={{
          position: "absolute",
          top: radius ? 16 : Math.max(insets.top, 16),
          left: 16,
          right: 16,
          justifyContent: "space-between",
        }}
      >
        <PhotoButton icon={ArrowLeft} label="Go back" onPress={() => goBack()} />
        <Row style={{ gap: 10 }}>
          <PhotoButton
            icon={copied ? Check : Share2}
            label={copied ? "Link copied" : "Share recipe"}
            onPress={() => void share()}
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
  const t = useTranslate();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(label)}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: "rgba(0,0,0,0.46)",
        alignItems: "center",
        justifyContent: "center",
        opacity: pressed ? 0.7 : 1,
        transform: [{ scale: pressed ? 0.94 : 1 }],
      })}
    >
      <Icon
        size={21}
        color="#FFFFFF"
        fill={active ? "#FFFFFF" : "none"}
        strokeWidth={2}
      />
    </Pressable>
  );
}
