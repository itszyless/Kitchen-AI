import { Compass } from "lucide-react-native";
import { goHome } from "@/lib/nav";
import { Button, Empty, Screen } from "@/components/ui";

export default function NotFound() {
  return (
    <Screen style={{ flexGrow: 1, justifyContent: "center" }}>
      <Empty
        icon={Compass}
        title="This page isn’t on the menu"
        body="The link may be old or incomplete."
      >
        <Button label="Go home" onPress={() => goHome()} />
      </Empty>
    </Screen>
  );
}
