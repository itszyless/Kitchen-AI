import { memo } from "react";
import { Pressable, View } from "react-native";
import { Bookmark, Sparkles } from "lucide-react-native";
import * as Haptics from "@/services/haptics";
import { SkeletonImage } from "@/components/Skeleton";
import { T, Tap } from "@/components/ui";
import { photoFor } from "@/lib/photo";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";
import { tokens } from "@/theme/tokens";
import { useTranslate } from "@/i18n";

/** Round bookmark on a photo. Subscribes to its own recipe only, so lists stay still. */
export function SaveButton({ id, title }: { id: string; title: string }) {
  const saved = useCook((s) => s.saved.includes(id));
  const toggle = useCook((s) => s.toggleSaved);
  const t = useTranslate();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: saved }}
      accessibilityLabel={
        t(saved ? "Unsave recipe" : "Save recipe") + ": " + title
      }
      hitSlop={8}
      onPress={() => {
        toggle(id);
        void Haptics.selectionAsync().catch(() => {});
      }}
      style={({ pressed }) => ({
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: "rgba(255,255,255,0.94)",
        alignItems: "center",
        justifyContent: "center",
        transform: [{ scale: pressed ? 0.88 : 1 }],
      })}
    >
      <Bookmark
        size={18}
        color="#111113"
        fill={saved ? "#111113" : "none"}
        strokeWidth={2}
      />
    </Pressable>
  );
}

/**
 * Photo card for grids and rails. `original` keeps the title as written, for
 * community and AI recipes that have no fixed translation.
 */
export const FoodCard = memo(function FoodCard({
  id,
  title,
  image,
  meta,
  note,
  width,
  original = false,
  saveable = true,
  ai = false,
  onOpen,
}: {
  id: string;
  title: string;
  image?: string;
  meta: string;
  /** Pantry match or similar, in bold under the details. */
  note?: string;
  width: number;
  original?: boolean;
  saveable?: boolean;
  /** AI recipes have no photo; a quiet tile stands in instead of a fake one. */
  ai?: boolean;
  onOpen: (id: string) => void;
}) {
  const c = useTheme();
  const t = useTranslate();
  const height = Math.round(width * 0.78);
  return (
    <View
      style={[
        { width, borderRadius: 22, backgroundColor: c.surface, flexShrink: 0 },
        c.dark ? null : tokens.shadow.card,
      ]}
    >
      <Tap
        accessibilityLabel={title}
        onPress={() => onOpen(id)}
        style={{ borderRadius: 22, overflow: "hidden", minHeight: height + 86 }}
      >
        {ai ? (
          <View
            style={{
              height,
              backgroundColor: c.soft,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Sparkles size={34} color={c.text} strokeWidth={1.6} />
          </View>
        ) : (
          <SkeletonImage
            source={photoFor(image, width)}
            recyclingKey={id}
            cachePolicy="memory-disk"
            contentFit="cover"
            style={{ height, width: "100%" }}
          />
        )}
        <View style={{ padding: 12, paddingBottom: 14, gap: 4 }}>
          <T
            bold
            size={15}
            numberOfLines={2}
            original={original}
            style={{ lineHeight: 19 }}
          >
            {title}
          </T>
          {meta ? (
            <T muted size={13} numberOfLines={1}>
              {meta}
            </T>
          ) : null}
          {note ? (
            <T
              size={12}
              numberOfLines={1}
              original
              style={{ fontWeight: "600" }}
            >
              {t(note)}
            </T>
          ) : null}
        </View>
      </Tap>
      {saveable ? (
        <View style={{ position: "absolute", top: 10, right: 10 }}>
          <SaveButton id={id} title={title} />
        </View>
      ) : null}
    </View>
  );
});
