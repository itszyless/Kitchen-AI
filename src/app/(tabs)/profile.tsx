import { useCallback, useMemo, useState } from "react";
import { View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import {
  Bookmark,
  ChefHat,
  Flame,
  Settings,
  ShieldAlert,
  ShoppingBasket,
  Target,
  UserPen,
  Utensils,
} from "lucide-react-native";
import { CountryFlag } from "@/components/CountryFlag";
import { StatCard, metricTints } from "@/components/metrics";
import { PlusCard } from "@/components/plus-card";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import { FoodCard } from "@/components/recipe/FoodCard";
import { Rail } from "@/components/recipe/Rail";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import {
  Button,
  Card,
  Group,
  IconButton,
  ListRow,
  Row,
  Screen,
  SectionHeader,
  T,
} from "@/components/ui";
import { recipes } from "@/data/catalog";
import { cookingStreak } from "@/domain/activity";
import { countryName } from "@/domain/countries";
import { activeDays } from "@/domain/rewards";
import {
  catalogMeta,
  libraryMeta,
  openCatalog,
  openLibrary,
} from "@/lib/recipe-meta";
import { useAuth } from "@/services/supabase/AuthProvider";
import { supabase } from "@/services/supabase/client";
import { useLibrary } from "@/state/library";
import { useCook } from "@/state/store";
import { useLayout } from "@/theme/useLayout";

type OwnRecipe = { id: string; title: string; status: string; minutes: number };

export default function Profile() {
  const { session } = useAuth();
  const { wide } = useLayout();
  const p = useCook((s) => s.preferences);
  const completed = useCook((s) => s.completed);
  const saved = useCook((s) => s.saved);
  const shopping = useCook((s) => s.shopping);
  const cooked = useCook((s) => s.cookedDays);
  const diary = useCook((s) => s.diary);
  const shieldDays = useCook((s) => s.shieldDays);
  const streak = useMemo(
    () => cookingStreak(activeDays(cooked, diary, shieldDays)).count,
    [cooked, diary, shieldDays],
  );
  const { recipes: library } = useLibrary();
  const [own, setOwn] = useState<OwnRecipe[]>([]);
  const userId = session?.user.id;
  useFocusEffect(
    useCallback(() => {
      let active = true;
      if (!userId || !supabase) {
        setOwn([]);
        return;
      }
      void supabase
        .from("recipes")
        .select("id,title,status,minutes")
        .eq("author_id", userId)
        .order("created_at", { ascending: false })
        .limit(30)
        .then(
          ({ data }) => {
            if (active && data) setOwn(data);
          },
          () => {
            // Offline: keep what is on screen. Nothing else depends on it.
          },
        );
      return () => {
        active = false;
      };
    }, [userId]),
  );
  const savedCards = useMemo(() => {
    const ids = new Set(saved);
    return [
      ...recipes
        .filter((r) => ids.has(r.id))
        .map((r) => ({
          id: r.id,
          title: r.title,
          image: r.image,
          meta: catalogMeta(r),
          library: false,
        })),
      ...(library ?? [])
        .filter((r) => ids.has(r.id))
        .map((r) => ({
          id: r.id,
          title: r.title,
          image: r.image,
          meta: libraryMeta(r),
          library: true,
        })),
    ];
  }, [saved, library]);
  const toBuy = shopping.filter((i) => !i.checked).length;
  const allergies = [...p.allergies, ...(p.customAllergies ?? [])];
  const diets = [
    ...(p.diet === "Anything" ? [] : [p.diet]),
    ...(p.foodPreferences ?? []),
  ];

  const identity = (
    <Card style={{ padding: 20, gap: 18 }}>
      <Row style={{ gap: 16 }}>
        <ProfileAvatar />
        <View style={{ flex: 1, gap: 3 }}>
          <Row style={{ gap: 6 }}>
            <T
              bold
              size={22}
              numberOfLines={1}
              original={Boolean(session)}
              style={{ flexShrink: 1 }}
            >
              {session?.user.user_metadata?.username || "Home cook"}
            </T>
            {session?.user.email_confirmed_at ? (
              <View accessible accessibilityLabel="Email verified">
                <VerifiedBadge size={19} />
              </View>
            ) : null}
          </Row>
          {p.showCountry === true ? (
            <Row style={{ gap: 7 }}>
              <CountryFlag code={p.country} width={18} />
              <T muted size={14}>
                {countryName(p.country)}
              </T>
            </Row>
          ) : (
            <T muted size={14}>
              Your kitchen, on this device.
            </T>
          )}
        </View>
      </Row>
      {session ? null : (
        <Row style={{ gap: 10 }}>
          <View style={{ flex: 1.3 }}>
            <Button
              small
              label="Create account"
              onPress={() =>
                router.push({ pathname: "/auth", params: { mode: "register" } })
              }
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              small
              secondary
              label="Sign in"
              onPress={() => router.push("/auth")}
            />
          </View>
        </Row>
      )}
    </Card>
  );
  const stats = (
    <Row style={{ gap: 10 }}>
      <StatCard
        value={completed}
        label="Meals made"
        icon={ChefHat}
        tint={metricTints.cooked}
      />
      <StatCard value={streak} label="Day streak" icon={Flame} tint="#D87928" />
      <StatCard
        value={saved.length}
        label="Saved"
        icon={Bookmark}
        tint={metricTints.pantry}
      />
    </Row>
  );
  const links = (
    <Group>
      <ListRow
        icon={ShoppingBasket}
        title="Shopping list"
        value={toBuy ? String(toBuy) : undefined}
        onPress={() => router.push("/shopping")}
      />
      <ListRow
        icon={Target}
        title="Daily goal"
        onPress={() =>
          router.push({ pathname: "/setup", params: { edit: "1" } })
        }
      />
      {p.showDiet === true || diets.length ? (
        <ListRow
          icon={Utensils}
          title="Food preferences"
          body={diets.length ? diets.join(" · ") : "Anything"}
          onPress={() => router.push("/settings")}
        />
      ) : null}
      {p.showAllergies === true || allergies.length ? (
        <ListRow
          icon={ShieldAlert}
          title="Allergies"
          body={allergies.length ? allergies.join(" · ") : "No food allergies"}
          onPress={() => router.push("/settings")}
        />
      ) : null}
      {session ? (
        <ListRow
          icon={UserPen}
          title="Edit profile"
          onPress={() => router.push("/edit-profile")}
        />
      ) : null}
      <ListRow
        icon={Settings}
        title="Settings"
        onPress={() => router.push("/settings")}
      />
    </Group>
  );
  return (
    <Screen width={wide ? "wide" : "phone"} style={{ gap: 20 }}>
      <Row style={{ justifyContent: "space-between" }}>
        <T bold size={32} accessibilityRole="header">
          Profile
        </T>
        <IconButton
          card
          icon={Settings}
          label="Settings"
          onPress={() => router.push("/settings")}
        />
      </Row>
      {wide ? (
        <Row style={{ gap: 24, alignItems: "flex-start" }}>
          <View style={{ flex: 1, gap: 16 }}>
            {identity}
            {stats}
            <PlusCard member={Boolean(session)} />
          </View>
          <View style={{ flex: 1 }}>{links}</View>
        </Row>
      ) : (
        <>
          {identity}
          {stats}
          {links}
          <PlusCard member={Boolean(session)} />
        </>
      )}
      {savedCards.length ? (
        <View style={{ gap: 14 }}>
          <SectionHeader title="Saved recipes" />
          <Rail>
            {savedCards.map((r) => (
              <FoodCard
                key={r.id}
                id={r.id}
                title={r.title}
                image={r.image}
                meta={r.meta}
                original={r.library}
                width={184}
                onOpen={r.library ? openLibrary : openCatalog}
              />
            ))}
          </Rail>
        </View>
      ) : null}
      {own.length ? (
        <Group title="Your recipes">
          {own.map((r) => (
            <ListRow key={r.id} title={r.title} value={r.minutes + " min"} />
          ))}
        </Group>
      ) : null}
    </Screen>
  );
}
