import { Brand } from "@/components/Brand";
import { useCallback, useEffect, useRef, useState } from "react";
import { View, Pressable, Platform, AppState, Linking } from "react-native";
import { StatusBar } from "expo-status-bar";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { router, useLocalSearchParams, useFocusEffect } from "expo-router";
import {
  Barcode,
  Camera,
  Carrot,
  ImagePlus,
  LockKeyhole,
  Package,
  ScanLine,
  Search,
  X,
  Zap,
} from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Back,
  Button,
  Card,
  Group,
  IconTile,
  ListRow,
  Screen,
  Segmented,
  T,
} from "@/components/ui";
import { kitchenAI } from "@/services/ai/client";
import { recognitionCandidates } from "@/services/ai/results";
import { barcodeSchema } from "@/services/products/provider";
import { useScan } from "@/state/scan";
import { useAuth } from "@/services/supabase/AuthProvider";
import { mealEstimateSchema, useMealScan } from "@/services/ai/meal";
type Mode = "Food" | "Barcode" | "Fridge";
const modes: Mode[] = ["Food", "Fridge", "Barcode"];
const modeLabels: Record<Mode, string> = {
  Food: "Meal",
  Barcode: "Barcode",
  Fridge: "Fridge",
};
export default function Capture() {
  const { session } = useAuth();
  const params = useLocalSearchParams<{ mode?: string; to?: string }>();
  const [mode, setMode] = useState<Mode>(
    params.mode === "barcode"
      ? "Barcode"
      : params.mode === "ingredients" || params.mode === "fridge"
        ? "Fridge"
        : "Food",
  );
  const saveMeal = useMealScan((s) => s.set);
  const locked = !session && mode !== "Barcode";
  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const permissionAsked = useRef(false);
  useEffect(() => {
    // A browser should only ask for the camera after a click.
    if (
      Platform.OS === "web" ||
      !permission ||
      permission.granted ||
      !permission.canAskAgain ||
      permissionAsked.current
    )
      return;
    permissionAsked.current = true;
    void requestPermission().catch(() => {});
  }, [permission, requestPermission]);

  const [active, setActive] = useState(AppState.currentState === "active");
  const [focused, setFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      setActive(state === "active");
      if (state === "active" && Platform.OS !== "web") void getPermission();
    });
    return () => subscription.remove();
  }, [getPermission]);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [torch, setTorch] = useState(false);
  const camera = useRef<CameraView>(null);
  const inFlight = useRef(false);
  const alive = useRef(true);

  const save = useScan((s) => s.set);
  const insets = useSafeAreaInsets();
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const process = useCallback(
    async (uri: string) => {
      const context = ImageManipulator.manipulate(uri);
      context.resize({ width: 1200 });
      const image = await context.renderAsync();
      const compressed = await image.saveAsync({
        format: SaveFormat.JPEG,
        compress: 0.7,
        base64: true,
      });
      if (!compressed.base64 || compressed.base64.length > 3000000)
        throw new Error("Please choose a smaller photo.");
      if (mode === "Food") {
        const meal = mealEstimateSchema.parse(
          await kitchenAI({ action: "meal", image: compressed.base64 }),
        );
        if (!meal.items.length)
          throw new Error("No food found. Try a closer, brighter photo.");
        if (alive.current) {
          saveMeal(meal, uri);
          router.replace("/meal");
        }
        return;
      }
      const data = await kitchenAI({
        action: "scan",
        image: compressed.base64,
      });
      const candidates = recognitionCandidates(data);
      if (!candidates.length)
        throw new Error(
          "No clear food items found. Try a closer, brighter photo.",
        );
      if (alive.current) {
        save(candidates, uri);
        router.replace("/review");
      }
    },
    [save, saveMeal, mode],
  );
  const shoot = useCallback(async () => {
    if (inFlight.current || !camera.current || !ready || !active || !focused)
      return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      const picture = await camera.current.takePictureAsync({
        quality: 0.7,
        shutterSound: false,
      });
      if (!picture) throw new Error("Could not take the photo. Try again.");
      await process(picture.uri);
    } catch (e) {
      if (alive.current)
        setError(
          e instanceof Error ? e.message : "Scan failed. Please try again.",
        );
    } finally {
      inFlight.current = false;
      if (alive.current) setBusy(false);
    }
  }, [process, ready, active, focused]);
  const pick = async () => {
    if (inFlight.current) return;

    setError("");
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        exif: false,
        quality: 0.8,
      });
      if (result.canceled) return;
      inFlight.current = true;
      setBusy(true);
      await process(result.assets[0].uri);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not open this photo.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };
  if (!permission?.granted) {
    const blocked = permission?.canAskAgain === false;
    const copy = {
      Food: ["Scan food", "Recognize food from a photo"],
      Fridge: [
        "Scan your fridge",
        "Turn a photo of your shelves into pantry items you can review.",
      ],
      Barcode: ["Scan a barcode", "Add a packaged product"],
    }[mode];
    return (
      <Screen style={{ gap: 20 }}>
        <Back title="Scan food" />
        <Segmented
          label="Scan"
          options={modes.map((value) => ({ value, label: modeLabels[value] }))}
          value={mode}
          onChange={(value) => {
            setMode(value);
            setError("");
          }}
        />
        <Card
          style={{
            borderRadius: 28,
            padding: 24,
            paddingTop: 32,
            gap: 20,
            alignItems: "center",
          }}
        >
          <IconTile
            icon={locked ? LockKeyhole : mode === "Barcode" ? Barcode : Camera}
            size={84}
          />
          <View style={{ gap: 6, alignItems: "center" }}>
            <T
              bold
              size={26}
              style={{ textAlign: "center" }}
              accessibilityRole="header"
            >
              {copy[0]}
            </T>
            <T muted style={{ textAlign: "center", maxWidth: 360 }}>
              {locked
                ? "Create a free account to estimate meals and recognize your fridge from a photo. Barcodes work without an account."
                : copy[1]}
            </T>
          </View>
          <View style={{ gap: 10, width: "100%", maxWidth: 400 }}>
            {locked ? (
              <>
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
              </>
            ) : (
              <>
                {mode === "Barcode" ? null : (
                  <Button
                    icon={ImagePlus}
                    label={busy ? "Scanning…" : "Choose photo"}
                    disabled={busy}
                    onPress={() => void pick()}
                  />
                )}
                {blocked && Platform.OS === "web" ? (
                  <T muted size={14} style={{ textAlign: "center" }}>
                    The camera is blocked. Allow it in your browser’s site
                    settings.
                  </T>
                ) : (
                  <Button
                    secondary={mode !== "Barcode"}
                    icon={Camera}
                    label={blocked ? "Open settings" : "Open camera"}
                    disabled={busy}
                    onPress={() =>
                      void (blocked
                        ? Linking.openSettings()
                        : requestPermission())
                    }
                  />
                )}
              </>
            )}
            {error ? (
              <T accessibilityRole="alert" style={{ textAlign: "center" }}>
                {error}
              </T>
            ) : null}
          </View>
        </Card>
        <Group title="Quick add">
          <ListRow
            icon={Barcode}
            title="Enter barcode"
            onPress={() =>
              router.push({
                pathname: "/barcode",
                params: { to: params.to === "pantry" ? "pantry" : "diary" },
              })
            }
          />
          <ListRow
            icon={Search}
            title="Search foods"
            onPress={() => router.push("/log")}
          />
          <ListRow
            icon={Carrot}
            title="Add ingredients"
            onPress={() => router.push("/add")}
          />
          <ListRow
            icon={Package}
            title="Search food products"
            onPress={() => router.push("/products")}
          />
        </Group>
        {mode === "Barcode" ? null : (
          <T muted size={13} style={{ textAlign: "center" }}>
            Photos are processed by Groq to identify food. You review each
            result before saving.
          </T>
        )}
      </Screen>
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: "#101113" }}>
      <StatusBar style="light" />
      <CameraView
        active={active && focused}
        ref={camera}
        style={{ flex: 1 }}
        facing="back"
        enableTorch={torch}
        onCameraReady={() => setReady(true)}
        barcodeScannerSettings={{
          barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e"],
        }}
        onBarcodeScanned={
          mode === "Barcode"
            ? (event) => {
                if (
                  !active ||
                  !focused ||
                  inFlight.current ||
                  !barcodeSchema.safeParse(event.data).success
                )
                  return;
                inFlight.current = true;
                router.replace({
                  pathname: "/barcode",
                  params: {
                    code: event.data,
                    to: params.to === "pantry" ? "pantry" : "diary",
                  },
                });
              }
            : undefined
        }
      />
      <View
        style={{
          pointerEvents: "box-none",
          position: "absolute",
          inset: 0,
          justifyContent: "space-between",
          paddingTop: Math.max(insets.top, 20),
          paddingBottom: Math.max(insets.bottom, 16),
          paddingHorizontal: 20,
        }}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close camera"
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/")
            }
            style={{
              padding: 12,
              backgroundColor: "#00000066",
              borderRadius: 24,
            }}
          >
            <X size={24} color="white" />
          </Pressable>
          <View
            style={{
              justifyContent: "center",
              paddingHorizontal: 12,
              borderRadius: 24,
              backgroundColor: "#00000088",
            }}
          >
            <Brand light width={150} />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Toggle flash"
            onPress={() => setTorch(!torch)}
            style={{
              padding: 12,
              backgroundColor: "#00000066",
              borderRadius: 24,
            }}
          >
            <Zap size={24} color={torch ? "#F4C44E" : "white"} />
          </Pressable>
        </View>
        {locked ? (
          <View
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: 24,
              padding: 20,
              gap: 12,
            }}
          >
            <T bold size={20} style={{ color: "#171719" }}>
              Sign in to scan with AI
            </T>
            <T size={14} style={{ color: "#5B5D63" }}>
              Create a free account to estimate meals and recognize your fridge
              from a photo. Barcodes work without an account.
            </T>
            <Button
              label="Create account"
              onPress={() =>
                router.push({ pathname: "/auth", params: { mode: "register" } })
              }
            />
            <Button
              secondary
              label="Sign in"
              onPress={() => router.push("/auth")}
            />
          </View>
        ) : (
          <View
            style={{ pointerEvents: "none", alignItems: "center", gap: 16 }}
          >
            {mode === "Barcode" ? (
              <View
                style={{
                  width: "90%",
                  maxWidth: 320,
                  height: 110,
                  borderWidth: 2,
                  borderColor: "white",
                  borderRadius: 16,
                }}
              />
            ) : (
              <ScanLine size={170} strokeWidth={0.6} color="white" />
            )}
            <T
              bold
              size={18}
              style={{
                color: "white",
                textAlign: "center",
                backgroundColor: "#00000066",
                padding: 10,
                borderRadius: 10,
              }}
            >
              {busy
                ? mode === "Food"
                  ? "Estimating your meal…"
                  : "Finding your ingredients…"
                : mode === "Barcode"
                  ? "Hold the barcode inside the frame"
                  : mode === "Food"
                    ? "Fit your whole meal in the frame"
                    : "Keep your ingredients in the frame"}
            </T>
          </View>
        )}
        <View style={{ gap: 18 }}>
          {error ? (
            <T
              accessibilityRole="alert"
              style={{
                color: "white",
                backgroundColor: "#202124",
                padding: 12,
                borderRadius: 12,
              }}
            >
              {error}
            </T>
          ) : null}
          <View
            style={{
              flexDirection: "row",
              backgroundColor: "#FFFFFF",
              borderRadius: 999,
              padding: 5,
            }}
          >
            {modes.map((m) => (
              <Pressable
                key={m}
                accessibilityRole="tab"
                accessibilityState={{ selected: mode === m }}
                disabled={busy}
                onPress={() => {
                  setMode(m);

                  setError("");
                }}
                style={{
                  flex: 1,
                  paddingVertical: 13,
                  borderRadius: 999,
                  backgroundColor: mode === m ? "#171719" : "transparent",
                }}
              >
                <T
                  size={13}
                  bold
                  style={{
                    textAlign: "center",
                    color: mode === m ? "white" : "#171719",
                  }}
                >
                  {modeLabels[m]}
                </T>
              </Pressable>
            ))}
          </View>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-around",
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Choose photo"
              disabled={busy || locked || mode === "Barcode"}
              onPress={() => void pick()}
              style={{ padding: 14 }}
            >
              <ImagePlus size={26} color="white" />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Take photo"
              disabled={busy || mode === "Barcode" || locked}
              onPress={() => void shoot()}
              style={{
                width: 76,
                height: 76,
                borderRadius: 38,
                borderWidth: 4,
                borderColor: "white",
                padding: 5,
                opacity: busy || locked || mode === "Barcode" ? 0.5 : 1,
              }}
            >
              <View
                style={{ flex: 1, borderRadius: 32, backgroundColor: "white" }}
              />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                mode === "Fridge" ? "Search ingredients" : "Search food"
              }
              disabled={busy}
              onPress={() => router.push(mode === "Fridge" ? "/add" : "/log")}
              style={{ padding: 14 }}
            >
              <Search size={26} color="white" />
            </Pressable>
          </View>
          <T size={11} style={{ color: "#FFFFFF", textAlign: "center" }}>
            Photos are processed with AI. Check every result.
          </T>
        </View>
      </View>
    </View>
  );
}
