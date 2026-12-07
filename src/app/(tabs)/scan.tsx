import { AppIcon } from "@/components/app-icon";
import appIcon from "../../../assets/images/brand/icon-light.png";
import { router } from "expo-router";
import { View, Pressable } from "react-native";
import { Image } from "expo-image";
import {
  Refrigerator,
  Barcode,
  Search,
  Carrot,
  ChevronRight,
} from "lucide-react-native";
import { Screen, T, Row } from "@/components/ui";
import { useTheme } from "@/theme/useTheme";
export default function Scan() {
  const c = useTheme();
  return (
    <Screen style={{ gap: 24 }}>
      <T bold size={32}>
        Add to your kitchen
      </T>
      <T muted>Start with what you have.</T>
      <View style={{ alignItems: "center", paddingVertical: 8 }}>
        <Image
          source={appIcon}
          style={{
            width: 136,
            height: 136,
            borderRadius: 32,
            borderWidth: 1.5,
            borderColor: c.border,
          }}
        />
      </View>
      <View>
        {[
          {
            icon: Refrigerator,
            title: "Scan fridge",
            body: "Recognize food from a photo",
            route: "/capture" as const,
          },
          {
            icon: Carrot,
            title: "Scan ingredients",
            body: "Take a photo of your ingredients",
            route: "/capture" as const,
          },
          {
            icon: Barcode,
            title: "Scan barcode",
            body: "Add a packaged product",
            route: "/barcode" as const,
          },
          {
            icon: Search,
            title: "Search manually",
            body: "Find an ingredient by name",
            route: "/add" as const,
          },
        ].map(({ icon: Icon, title, body, route }) => (
          <Pressable
            key={title}
            accessibilityRole="button"
            accessibilityLabel={title}
            onPress={() =>
              route === "/capture"
                ? router.push({
                    pathname: "/capture",
                    params: {
                      mode:
                        title === "Scan ingredients" ? "ingredients" : "fridge",
                    },
                  })
                : route === "/barcode"
                  ? router.push({
                      pathname: "/capture",
                      params: { mode: "barcode" },
                    })
                  : router.push(route)
            }
            style={{
              paddingVertical: 18,
              borderBottomWidth: 1,
              borderColor: c.border,
            }}
          >
            <Row>
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 15,
                  backgroundColor: c.surface,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {title === "Scan fridge" ? (
                  <AppIcon name="pantry" size={24} />
                ) : (
                  <Icon color={c.text} size={24} />
                )}
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <T bold size={17}>
                  {title}
                </T>
                <T muted size={12}>
                  {body}
                </T>
              </View>
              <ChevronRight color={c.muted} size={20} />
            </Row>
          </Pressable>
        ))}
      </View>
      <T muted size={12}>
        Review every item before it reaches your pantry. You choose which photo
        to send for recognition.
      </T>
    </Screen>
  );
}
