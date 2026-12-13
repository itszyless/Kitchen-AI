import { SkeletonImage, SkeletonList } from "@/components/Skeleton";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { View, Pressable, ScrollView } from "react-native";
import {
  ShoppingBasket,
  Settings,
  Gem,
  Target,
  ChefHat,
} from "lucide-react-native";
import {
  Screen,
  T,
  Row,
  Button,
  SectionHeader,
  Card,
  List,
  ListRow,
  IconButton,
} from "@/components/ui";
import { DIAMOND } from "@/components/Diamonds";
import { STREAK } from "@/components/home";
import { activeDays } from "@/domain/rewards";
import { cookingStreak } from "@/domain/activity";
import { AppIcon } from "@/components/app-icon";
import { PlusCard } from "@/components/plus-card";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";
import { useAuth } from "@/services/supabase/AuthProvider";
import { supabase } from "@/services/supabase/client";
import { countryName } from "@/domain/countries";
import { CountryFlag } from "@/components/CountryFlag";
import {
  recipeLibrary,
  libraryEligible,
  libraryThumb,
} from "@/data/recipeLibrary";
type OwnRecipe = { id: string; title: string; status: string; minutes: number };
export default function Profile() {
  const { session } = useAuth();
  const p = useCook((s) => s.preferences);
  const completed = useCook((s) => s.completed);
  const c = useTheme();
  const diamonds = useCook((s) => s.diamonds);
  const cooked = useCook((s) => s.cookedDays);
  const diary = useCook((s) => s.diary);
  const shieldDays = useCook((s) => s.shieldDays);
  const streak = cookingStreak(
    activeDays(cooked, diary, shieldDays),
    new Date(),
  );
  const [own, setOwn] = useState<OwnRecipe[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const userId = session?.user.id;
  useFocusEffect(
    useCallback(() => {
      let active = true;
      setOwn([]);
      setError("");
      if (!userId || !supabase) return;
      setLoading(true);
      void supabase
        .from("recipes")
        .select("id,title,status,minutes")
        .eq("author_id", userId)
        .order("created_at", { ascending: false })
        .limit(30)
        .then(
          ({ data, error }) => {
            if (!active) return;
            setLoading(false);
            if (error)
              setError(
                "Could not load your recipes. Please check your connection.",
              );
            else setOwn(data ?? []);
          },
          () => {
            if (active) {
              setLoading(false);
              setError("Could not load your recipes. Please try again.");
            }
          },
        );
      return () => {
        active = false;
      };
    }, [userId]),
  );
  const community = recipeLibrary
    .filter((r) => libraryEligible(r, p))
    .slice(0, 6);
  const name = session?.user.user_metadata?.username || "Home cook";
  const stats = [
    {
      value: completed,
      label: completed === 1 ? "Meal cooked" : "Meals cooked",
    },
    { value: streak.count, label: "Day streak", tint: STREAK },
    { value: diamonds, label: "Diamonds", tint: DIAMOND },
  ];
  return (
    <Screen
      tab
      title="Profile"
      right={
        <IconButton
          icon={Settings}
          label="Settings"
          onPress={() => router.push("/settings")}
        />
      }
    >
      <Card padding={20} style={{ alignItems: "center", gap: 14 }}>
        <ProfileAvatar />
        <View style={{ alignItems: "center", gap: 4 }}>
          <Row style={{ gap: 6 }}>
            <T
              size={22}
              style={{ fontWeight: "800" }}
              original={Boolean(session?.user.user_metadata?.username)}
            >
              {name}
            </T>
            {session?.user.email_confirmed_at ? (
              <View accessible accessibilityLabel="Email verified">
                <VerifiedBadge size={20} />
              </View>
            ) : null}
            {session ? (
              <View accessible accessibilityLabel="Plus beta preview">
                <AppIcon name="plus" size={21} />
              </View>
            ) : null}
          </Row>
          {p.showCountry === true ? (
            <Row style={{ gap: 6 }}>
              <CountryFlag code={p.country} width={18} />
              <T muted size={13}>
                {countryName(p.country)}
              </T>
            </Row>
          ) : !session ? (
            <T muted size={13}>
              Your kitchen, on this device.
            </T>
          ) : null}
        </View>
        <Row style={{ alignSelf: "stretch", gap: 8 }}>
          {stats.map((st) => (
            <View
              key={st.label}
              style={{
                flex: 1,
                alignItems: "center",
                paddingVertical: 12,
                borderRadius: 16,
                backgroundColor: c.fill,
                gap: 2,
              }}
            >
              <T
                size={20}
                style={{ fontWeight: "800", color: st.tint ?? c.text }}
                original
              >
                {String(st.value)}
              </T>
              <T muted size={12} numberOfLines={1}>
                {st.label}
              </T>
            </View>
          ))}
        </Row>
        {session ? (
          <View style={{ alignSelf: "stretch" }}>
            <Button
              secondary
              label="Edit profile"
              onPress={() => router.push("/edit-profile")}
            />
          </View>
        ) : (
          <View style={{ alignSelf: "stretch", gap: 8 }}>
            <Button
              label="Create account"
              onPress={() =>
                router.push({
                  pathname: "/auth",
                  params: { mode: "register" },
                })
              }
            />
            <Button
              secondary
              label="Sign in"
              onPress={() => router.push("/auth")}
            />
          </View>
        )}
      </Card>
      <List>
        <ListRow
          icon={ShoppingBasket}
          title="Shopping list"
          onPress={() => router.push("/shopping")}
        />
        <ListRow
          icon={Gem}
          tint={DIAMOND}
          title="Diamonds and chests"
          onPress={() => router.push("/diamonds")}
        />
        <ListRow
          icon={Target}
          title="Goals and diary"
          onPress={() => router.push("/diary")}
        />
        <ListRow
          icon={Settings}
          title="Settings"
          onPress={() => router.push("/settings")}
        />
      </List>
      {p.showDiet === true || p.showAllergies === true ? (
        <Card>
          {p.showDiet === true ? (
            <View style={{ gap: 2 }}>
              <T size={15} style={{ fontWeight: "700" }}>
                Food preferences
              </T>
              <T muted size={13}>
                {[p.diet, ...(p.foodPreferences ?? [])].join(" · ")}
              </T>
            </View>
          ) : null}
          {p.showAllergies === true ? (
            <View style={{ gap: 2 }}>
              <T size={15} style={{ fontWeight: "700" }}>
                Allergies
              </T>
              <T muted size={13}>
                {[...p.allergies, ...(p.customAllergies ?? [])].join(" · ") ||
                  "No food allergies"}
              </T>
            </View>
          ) : null}
        </Card>
      ) : null}
      <View style={{ gap: 12 }}>
        <SectionHeader title="Your recipes" />
        {session && loading ? (
          <SkeletonList rows={2} thumb={0} />
        ) : own.length ? (
          <List>
            {own.map((r) => (
              <ListRow
                key={r.id}
                icon={ChefHat}
                title={r.title}
                subtitle={`${r.minutes} min · ${r.status}`}
                original
              />
            ))}
          </List>
        ) : (
          <Card padding={16}>
            <T muted size={14}>
              {!session
                ? "Sign in to see recipes connected to your account."
                : error || "No recipes created yet."}
            </T>
          </Card>
        )}
      </View>
      <PlusCard member={Boolean(session)} />
      <View style={{ gap: 12 }}>
        <SectionHeader
          title="Community recipes"
          action="See all"
          onPress={() => router.push("/discover")}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginHorizontal: -20 }}
          contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }}
        >
          {community.map((r) => (
            <Pressable
              key={r.id}
              accessibilityRole="button"
              accessibilityLabel={r.title}
              onPress={() =>
                router.push({ pathname: "/library/[id]", params: { id: r.id } })
              }
              style={{ width: 156, gap: 8 }}
            >
              <SkeletonImage
                source={{ uri: libraryThumb(r.image) }}
                style={{ width: 156, height: 114, borderRadius: 18 }}
                contentFit="cover"
              />
              <T size={14} style={{ fontWeight: "700" }} numberOfLines={2}>
                {r.title}
              </T>
            </Pressable>
          ))}
        </ScrollView>
        <T muted size={11}>
          {community.length
            ? "Recipes contributed to TheMealDB."
            : "Community recipes do not have verified allergen data, so none are shown for these preferences."}
        </T>
      </View>
    </Screen>
  );
}
