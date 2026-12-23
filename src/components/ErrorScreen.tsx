import { View } from "react-native";
import { router, type ErrorBoundaryProps } from "expo-router";
import { CircleAlert } from "lucide-react-native";
import { Button, Empty, Screen } from "./ui";

/** Shown when a screen fails. Saved data is untouched, so trying again is safe. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <Screen style={{ flexGrow: 1, justifyContent: "center" }}>
      <Empty
        icon={CircleAlert}
        title="Something went wrong"
        body="Your pantry, recipes and diary are safe. Try again or go back home."
      />
      <View style={{ gap: 10 }}>
        <Button label="Try again" onPress={() => void retry()} />
        <Button
          secondary
          label="Go home"
          onPress={() => {
            router.replace("/");
            void retry();
          }}
        />
      </View>
    </Screen>
  );
}
