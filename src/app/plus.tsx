import { router } from "expo-router";
import { View } from "react-native";
import {
  CalendarHeart,
  Camera,
  Check,
  ChefHat,
  Repeat2,
  X,
} from "lucide-react-native";
import { Brand } from "@/components/Brand";
import {
  Button,
  Card,
  IconButton,
  IconTile,
  Row,
  Screen,
  T,
} from "@/components/ui";
import { goBack } from "@/lib/nav";
import { useAuth } from "@/services/supabase/AuthProvider";
import { useTheme } from "@/theme/useTheme";

const benefits = [
  {
    icon: ChefHat,
    title: "AI chef",
    body: "A new recipe from what you have, written for your diet, allergies, time and skill.",
  },
  {
    icon: Camera,
    title: "AI ingredient scanning",
    body: "Turn a photo of your shelves into pantry items you can review.",
  },
  {
    icon: Repeat2,
    title: "Smarter swaps",
    body: "Up to five substitution ideas that consider each ingredient's role.",
  },
  {
    icon: CalendarHeart,
    title: "Your personal plan",
    body: "Calorie and macro goals with recipes that fit what you have.",
  },
];

/** What an account adds. Plus costs nothing in this version, so no prices appear. */
export default function Plus() {
  const c = useTheme();
  const { session } = useAuth();
  return (
    <Screen
      style={{ gap: 24, flexGrow: 1 }}
      footer={
        session ? (
          <Button label="Done" onPress={() => goBack()} />
        ) : (
          <>
            <Button
              label="Create account"
              onPress={() =>
                router.replace({
                  pathname: "/auth",
                  params: { mode: "register" },
                })
              }
            />
            <Button secondary label="Not now" onPress={() => goBack()} />
          </>
        )
      }
    >
      <Row style={{ justifyContent: "space-between" }}>
        <Brand width={132} />
        <IconButton card icon={X} label="Close" onPress={() => goBack()} />
      </Row>
      <View style={{ gap: 8 }}>
        <T muted size={15} style={{ fontWeight: "600" }}>
          Kitchen AI Plus
        </T>
        <T bold size={34} accessibilityRole="header">
          More dinner ideas for your kitchen.
        </T>
        <T muted>
          {session
            ? "What’s included"
            : "Everything here comes with a free account."}
        </T>
      </View>
      <Card style={{ gap: 20, padding: 20 }}>
        {benefits.map((b) => (
          <Row key={b.title} style={{ gap: 14, alignItems: "flex-start" }}>
            <IconTile icon={b.icon} />
            <View style={{ flex: 1, gap: 2 }}>
              <T bold size={16}>
                {b.title}
              </T>
              <T muted size={14}>
                {b.body}
              </T>
            </View>
            {session ? (
              <Check
                size={20}
                color={c.success}
                strokeWidth={2.6}
                style={{ marginTop: 2 }}
              />
            ) : null}
          </Row>
        ))}
      </Card>
    </Screen>
  );
}
