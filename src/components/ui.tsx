import {
  PropsWithChildren,
  ReactNode,
  Children,
  Ref,
  useContext,
  useEffect,
  useState,
} from "react";
import { AppIcon } from "./app-icon";
import {
  StyleSheet,
  Switch,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  PressableProps,
  ScrollView,
  Text,
  TextInput,
  TextInputProps,
  TextProps,
  View,
  ViewStyle,
  StyleProp,
} from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useReducedMotion,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  ChevronRight,
  Search,
  LucideIcon,
  Utensils,
  X,
} from "lucide-react-native";
import { router } from "expo-router";
import * as Haptics from "@/services/haptics";
import { useTheme } from "@/theme/useTheme";
import { useTranslate } from "@/i18n";
import { tokens } from "@/theme/tokens";
import { TabBarInset } from "@/theme/useLayout";
import { Skeleton, SkeletonList } from "./Skeleton";
export function T({
  children,
  size = 16,
  muted = false,
  bold = false,
  original = false,
  style,
  ...props
}: TextProps & {
  size?: number;
  muted?: boolean;
  bold?: boolean;
  original?: boolean;
}) {
  const c = useTheme();
  const t = useTranslate();
  const weight = String(
    StyleSheet.flatten(style)?.fontWeight ?? (bold ? "700" : "400"),
  );
  const fontFamily =
    Number(weight) >= 800
      ? "SFBlack"
      : weight === "bold" || Number(weight) >= 600
        ? "SFBold"
        : Number(weight) >= 500
          ? "SFMedium"
          : "SFRegular";
  const parts = Children.toArray(children);
  const text = original
    ? children
    : parts.every(
          (part) => typeof part === "string" || typeof part === "number",
        )
      ? t(parts.join(""))
      : parts.map((part) => (typeof part === "string" ? t(part) : part));
  return (
    <Text
      {...props}
      style={[
        {
          fontSize: size,
          lineHeight: Math.round(
            size * (size >= 28 ? 1.12 : size >= 20 ? 1.25 : 1.4),
          ),
          color: muted ? c.muted : c.text,
          fontWeight: bold ? "700" : "400",
          letterSpacing: size >= 28 ? -0.8 : size >= 20 ? -0.4 : 0,
        },
        style,
        { fontFamily, fontWeight: "normal" },
      ]}
    >
      {text}
    </Text>
  );
}
const widths = {
  /** Forms and single-column pages. */
  phone: tokens.layout.phone,
  /** Pages with text and media. */
  reading: tokens.layout.reading,
  /** Multi-column pages on a computer. */
  wide: tokens.layout.wide,
};
export function Screen({
  children,
  style,
  footer,
  scrollRef,
  width = "phone",
  overlay,
}: PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
  footer?: ReactNode;
  scrollRef?: Ref<ScrollView>;
  width?: keyof typeof widths;
  /** Floats above the content at the bottom, for short messages. */
  overlay?: ReactNode;
}>) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const tabBar = useContext(TabBarInset);
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: c.bg }}
    >
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          {
            paddingTop: Math.max(insets.top, 20),
            paddingHorizontal: 20,
            paddingBottom: 40 + tabBar,
            gap: 20,
            width: "100%",
            maxWidth: widths[width],
            alignSelf: "center",
          },
          style,
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {children}
      </ScrollView>
      {overlay ? (
        <View
          style={{
            position: "absolute",
            pointerEvents: "box-none",
            left: 0,
            right: 0,
            bottom: (tabBar || insets.bottom) + 16,
            paddingHorizontal: 20,
            alignItems: "center",
          }}
        >
          {overlay}
        </View>
      ) : null}
      {footer ? (
        <View
          style={{
            borderTopWidth: StyleSheet.hairlineWidth,
            borderColor: c.border,
            backgroundColor: c.bg,
          }}
        >
          <View
            style={{
              paddingHorizontal: 20,
              paddingTop: 12,
              paddingBottom: Math.max(insets.bottom, 16),
              width: "100%",
              maxWidth: tokens.layout.phone,
              alignSelf: "center",
              gap: 8,
            }}
          >
            {footer}
          </View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}
/** Pressable that gives slightly under the finger and springs back. */
export function Tap({
  children,
  style,
  containerStyle,
  scaleTo = 0.975,
  onPress,
  haptic = false,
  ...props
}: Omit<PressableProps, "style" | "children"> & {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  scaleTo?: number;
  haptic?: boolean;
}) {
  const scale = useSharedValue(1);
  const reduce = useReducedMotion();
  const t = useTranslate();
  const a = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <Animated.View style={[containerStyle, a]}>
      <Pressable
        accessibilityRole="button"
        {...props}
        accessibilityLabel={
          props.accessibilityLabel ? t(props.accessibilityLabel) : undefined
        }
        onPressIn={() => {
          if (!reduce) scale.set(withTiming(scaleTo, { duration: 110 }));
        }}
        onPressOut={() => {
          scale.set(withSpring(1, tokens.motion.spring));
        }}
        onPress={(e) => {
          if (haptic) void Haptics.selectionAsync().catch(() => {});
          onPress?.(e);
        }}
        style={style}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
/** White card on the canvas. */
export function Card({
  children,
  style,
}: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const c = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: c.surface,
          borderRadius: tokens.radius.lg,
          padding: 18,
          gap: 12,
        },
        c.dark ? null : tokens.shadow.card,
        style,
      ]}
    >
      {children}
    </View>
  );
}
/** Equal columns that work the same on native and web. */
export function Grid({
  columns,
  gap = 16,
  children,
}: PropsWithChildren<{ columns: number; gap?: number }>) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", margin: -gap / 2 }}>
      {Children.toArray(children).map((child, i) => (
        <View key={i} style={{ width: `${100 / columns}%`, padding: gap / 2 }}>
          {child}
        </View>
      ))}
    </View>
  );
}
/** Themed switch. The label is read by screen readers. */
export function Toggle({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  const c = useTheme();
  const t = useTranslate();
  const thumb = value ? c.onPrimary : "#FFFFFF";
  return (
    <Switch
      accessibilityLabel={t(label)}
      value={value}
      disabled={disabled}
      onValueChange={onChange}
      trackColor={{ true: c.primary, false: c.dark ? "#4A4B53" : "#D3D3D9" }}
      thumbColor={thumb}
      ios_backgroundColor={c.dark ? "#4A4B53" : "#D3D3D9"}
      {...(Platform.OS === "web" ? { activeThumbColor: thumb } : null)}
    />
  );
}
/** Two to four exclusive options with a sliding selection. */
export function Segmented<V extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly { value: V; label: string }[];
  value: V;
  onChange: (value: V) => void;
  label: string;
}) {
  const c = useTheme();
  const t = useTranslate();
  const reduce = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const x = useSharedValue(index);
  useEffect(() => {
    x.set(
      reduce
        ? index
        : withSpring(index, { damping: 22, stiffness: 280, mass: 0.7 }),
    );
  }, [index, reduce, x]);
  const segment = width / options.length;
  const thumb = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() * segment }],
  }));
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={t(label)}
      style={{ backgroundColor: c.soft, borderRadius: 999, padding: 4 }}
    >
      <View
        style={{ flexDirection: "row" }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      >
        {width ? (
          <Animated.View
            style={[
              {
                position: "absolute",
                pointerEvents: "none",
                top: 0,
                bottom: 0,
                left: 0,
                width: segment,
                borderRadius: 999,
                backgroundColor: c.dark ? "#4A4B53" : "#FFFFFF",
              },
              c.dark ? null : tokens.shadow.card,
              thumb,
            ]}
          />
        ) : null}
        {options.map((o) => (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: o.value === value }}
            aria-selected={o.value === value}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              onChange(o.value);
            }}
            style={{
              flex: 1,
              minHeight: 40,
              paddingHorizontal: 6,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <T
              size={14}
              numberOfLines={1}
              style={{
                fontWeight: "600",
                color: o.value === value ? c.text : c.muted,
              }}
            >
              {o.label}
            </T>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
/** Round tile behind an icon. */
export function IconTile({
  icon: Icon,
  size = 44,
  color,
  background,
}: {
  icon: LucideIcon;
  size?: number;
  color?: string;
  background?: string;
}) {
  const c = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: background ?? c.soft,
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <Icon
        size={Math.round(size * 0.48)}
        color={color ?? c.text}
        strokeWidth={2}
      />
    </View>
  );
}
/** Rows of related settings or links in one card. */
export function Group({
  title,
  note,
  children,
}: PropsWithChildren<{ title?: string; note?: string }>) {
  const c = useTheme();
  const rows = Children.toArray(children);
  return (
    <View style={{ gap: 8 }}>
      {title ? (
        <T
          muted
          size={14}
          accessibilityRole="header"
          style={{ fontWeight: "600", paddingHorizontal: 6 }}
        >
          {title}
        </T>
      ) : null}
      <Card style={{ padding: 0, gap: 0, overflow: "hidden" }}>
        {rows.map((row, i) => (
          <View key={i}>
            {i ? (
              <View
                style={{
                  height: 1,
                  marginLeft: 18,
                  backgroundColor: c.border,
                  opacity: 0.7,
                }}
              />
            ) : null}
            {row}
          </View>
        ))}
      </Card>
      {note ? (
        <T muted size={13} style={{ paddingHorizontal: 6 }}>
          {note}
        </T>
      ) : null}
    </View>
  );
}
export function ListRow({
  icon,
  title,
  body,
  value,
  onPress,
  right,
  action,
  original,
  danger = false,
}: {
  icon?: LucideIcon;
  title: string;
  body?: string;
  value?: string;
  onPress?: () => void;
  /** Shown at the end of the row. */
  right?: ReactNode;
  /** A second button beside the row; it does not trigger `onPress`. */
  action?: ReactNode;
  /** The title is a name or already translated. */
  original?: boolean;
  danger?: boolean;
}) {
  const c = useTheme();
  const content = (
    <Row
      style={{
        minHeight: 58,
        paddingHorizontal: 18,
        paddingVertical: 11,
        gap: 14,
      }}
    >
      {icon ? (
        <IconTile icon={icon} size={34} color={danger ? c.danger : undefined} />
      ) : null}
      <View style={{ flex: 1, gap: 1 }}>
        <T
          size={16}
          original={original}
          style={{ fontWeight: "500", color: danger ? c.danger : c.text }}
        >
          {title}
        </T>
        {body ? (
          <T muted size={13}>
            {body}
          </T>
        ) : null}
      </View>
      {value ? (
        <T muted size={15} numberOfLines={1} style={{ maxWidth: "50%" }}>
          {value}
        </T>
      ) : null}
      {right ??
        (onPress && !action ? (
          <ChevronRight size={18} color={c.muted} />
        ) : null)}
    </Row>
  );
  if (!onPress) return content;
  const row = (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        flexGrow: 1,
        flexShrink: 1,
        backgroundColor: pressed ? c.soft : "transparent",
      })}
    >
      {content}
    </Pressable>
  );
  return action ? (
    <Row style={{ gap: 0, paddingRight: 14 }}>
      {row}
      {action}
    </Row>
  ) : (
    row
  );
}
export function Row({
  children,
  style,
}: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return (
    <View
      style={[{ flexDirection: "row", alignItems: "center", gap: 12 }, style]}
    >
      {children}
    </View>
  );
}
export const DANGER = "#E0484E";
export function Button({
  label,
  onPress,
  secondary = false,
  disabled = false,
  danger = false,
  small = false,
  icon: Icon,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
  /** Red, for destructive actions. With secondary: red text on a light tint. */
  danger?: boolean;
  /** Compact size for buttons inside cards. */
  small?: boolean;
  icon?: LucideIcon;
}) {
  const c = useTheme();
  const scale = useSharedValue(1);
  const reduce = useReducedMotion();
  const a = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const fg = disabled
    ? c.dark
      ? "#8E8E93"
      : "#FFFFFF"
    : danger
      ? secondary
        ? DANGER
        : "#FFFFFF"
      : secondary
        ? c.text
        : c.onPrimary;
  return (
    <Animated.View style={a}>
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        accessibilityState={{ disabled }}
        onPressIn={() => {
          if (!reduce) scale.set(withTiming(0.97, { duration: 110 }));
        }}
        onPressOut={() => {
          scale.set(withSpring(1, tokens.motion.spring));
        }}
        onPress={() => {
          void Haptics.selectionAsync().catch(() => {});
          onPress();
        }}
        style={({ pressed }) => ({
          backgroundColor: disabled
            ? c.dark
              ? "#2F3036"
              : "#CFCFD5"
            : danger
              ? secondary
                ? c.dark
                  ? "#3A1E20"
                  : "#FDECEC"
                : DANGER
              : secondary
                ? c.soft
                : c.primary,
          borderRadius: 999,
          minHeight: small ? 44 : 54,
          paddingHorizontal: small ? 16 : 22,
          paddingVertical: small ? 9 : 14,
          alignItems: "center",
          justifyContent: "center",
          opacity: pressed && !disabled ? 0.88 : 1,
        })}
      >
        <Row style={{ gap: 8 }}>
          {Icon ? <Icon size={20} color={fg} strokeWidth={2} /> : null}
          <T
            bold
            size={small ? 15 : 17}
            style={{ color: fg, textAlign: "center", flexShrink: 1 }}
          >
            {label}
          </T>
        </Row>
      </Pressable>
    </Animated.View>
  );
}
export function IconButton({
  icon: Icon,
  label,
  onPress,
  active = false,
  card = false,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  active?: boolean;
  /** White, for buttons that sit directly on the canvas. */
  card?: boolean;
}) {
  const c = useTheme();
  const t = useTranslate();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(label)}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: 15,
        backgroundColor: "transparent",
        alignItems: "center",
        justifyContent: "center",
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 22,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: card ? c.surface : c.soft,
        }}
      >
        <Icon
          size={20}
          color={active ? c.primary : c.text}
          fill={active ? c.primary : "none"}
          strokeWidth={2}
        />
      </View>
    </Pressable>
  );
}
export function Chip({
  label,
  selected = false,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      aria-selected={selected}
      onPress={onPress}
      style={({ pressed }) => ({
        paddingHorizontal: 16,
        minHeight: 40,
        justifyContent: "center",
        borderRadius: 999,
        backgroundColor: selected ? c.primary : c.surface,
        borderWidth: 1,
        borderColor: selected ? c.primary : c.border,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <T
        size={15}
        style={{
          color: selected ? c.onPrimary : c.text,
          fontWeight: "600",
        }}
      >
        {label}
      </T>
    </Pressable>
  );
}
export function Field(props: TextInputProps) {
  const c = useTheme();
  const t = useTranslate();
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  const bare = StyleSheet.flatten(props.style)?.borderWidth === 0;
  return (
    <View
      style={[
        { flex: StyleSheet.flatten(props.style)?.flex },
        props.secureTextEntry ? { position: "relative" } : undefined,
      ]}
    >
      <TextInput
        placeholderTextColor={c.muted}
        {...props}
        secureTextEntry={props.secureTextEntry && !visible}
        onFocus={(e) => {
          setFocused(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          props.onBlur?.(e);
        }}
        placeholder={props.placeholder ? t(props.placeholder) : undefined}
        accessibilityLabel={
          props.accessibilityLabel ? t(props.accessibilityLabel) : undefined
        }
        style={[
          {
            borderWidth: 1.5,
            borderColor: c.border,
            borderRadius: 16,
            minHeight: 54,
            paddingHorizontal: 16,
            paddingVertical: 14,
            color: c.text,
            backgroundColor: c.surface,
            fontSize: 16,
            fontFamily: "SFRegular",
          },
          props.style,
          // Web draws its own focus ring; use a themed border instead.
          Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
          focused && !bare ? { borderColor: c.text } : null,
          props.secureTextEntry ? { paddingRight: 54 } : undefined,
        ]}
      />
      {props.secureTextEntry ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(visible ? "Hide password" : "Show password")}
          onPress={() => setVisible((v) => !v)}
          style={{
            position: "absolute",
            right: 4,
            top: 4,
            bottom: 4,
            width: 44,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <AppIcon name={visible ? "visible" : "invisible"} size={22} />
        </Pressable>
      ) : null}
    </View>
  );
}
export function SearchBar(props: TextInputProps) {
  const c = useTheme();
  const t = useTranslate();
  const [focused, setFocused] = useState(false);
  return (
    <Row
      style={{
        backgroundColor: c.surface,
        borderRadius: 999,
        paddingLeft: 16,
        paddingRight: props.value ? 6 : 0,
        gap: 4,
        borderWidth: 1.5,
        borderColor: focused ? c.text : "transparent",
        ...(c.dark ? null : tokens.shadow.card),
      }}
    >
      <Search color={c.muted} size={20} />
      <Field
        {...props}
        onFocus={(e) => {
          setFocused(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          props.onBlur?.(e);
        }}
        style={{
          flex: 1,
          borderWidth: 0,
          backgroundColor: "transparent",
          minHeight: 50,
          paddingVertical: 12,
        }}
      />
      {props.value ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("Clear search")}
          onPress={() => props.onChangeText?.("")}
          hitSlop={8}
          style={{
            width: 36,
            height: 36,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <X size={18} color={c.muted} />
        </Pressable>
      ) : null}
    </Row>
  );
}
export function Back({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <Row>
      <IconButton
        card
        icon={ArrowLeft}
        label="Go back"
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace("/")
        }
      />
      <T bold size={17} style={{ flex: 1 }} numberOfLines={1}>
        {title}
      </T>
      {right}
    </Row>
  );
}
export const Panel = Card;
export function Empty({
  title,
  body,
  icon: Icon = Utensils,
  children,
}: PropsWithChildren<{ title: string; body: string; icon?: LucideIcon }>) {
  const c = useTheme();
  return (
    <View style={{ paddingVertical: 36, gap: 12, alignItems: "center" }}>
      <View
        style={{
          width: 76,
          height: 76,
          borderRadius: 38,
          backgroundColor: c.surface,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon color={c.primary} size={30} strokeWidth={1.8} />
      </View>
      <T bold size={22} style={{ textAlign: "center" }}>
        {title}
      </T>
      <T muted style={{ textAlign: "center", maxWidth: 320 }}>
        {body}
      </T>
      {children ? (
        <View style={{ paddingTop: 8, minWidth: 220 }}>{children}</View>
      ) : null}
    </View>
  );
}
/** Full-screen placeholder shaped like a typical page while data loads. */
export function Loading() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityLabel="Loading"
      accessibilityRole="progressbar"
      style={{
        flex: 1,
        backgroundColor: c.bg,
        paddingTop: insets.top + 16,
        paddingHorizontal: 20,
        gap: 18,
        width: "100%",
        maxWidth: tokens.layout.phone,
        alignSelf: "center",
      }}
    >
      <Row style={{ gap: 12 }}>
        <Skeleton width={44} height={44} radius={22} />
        <Skeleton width="40%" height={18} />
      </Row>
      <Skeleton width="70%" height={30} radius={12} />
      <Skeleton height={180} radius={24} />
      <SkeletonList rows={4} />
    </View>
  );
}
export function SectionHeader({
  title,
  action,
  onPress,
}: {
  title: string;
  action?: string;
  onPress?: () => void;
}) {
  const c = useTheme();
  return (
    <Row style={{ justifyContent: "space-between", minHeight: 32 }}>
      <T bold size={20} accessibilityRole="header" style={{ flex: 1 }}>
        {title}
      </T>
      {action ? (
        <Pressable
          accessibilityRole="button"
          onPress={onPress}
          hitSlop={8}
          style={{ minHeight: 32, justifyContent: "center" }}
        >
          <T size={15} style={{ color: c.muted, fontWeight: "600" }}>
            {action}
          </T>
        </Pressable>
      ) : null}
    </Row>
  );
}
export function Progress({ value }: { value: number }) {
  const c = useTheme();
  const width = useSharedValue(value);
  const reduced = useReducedMotion();
  useEffect(() => {
    width.value = withTiming(Math.max(0, Math.min(100, value)), {
      duration: reduced ? 0 : 240,
    });
  }, [value, width, reduced]);
  const a = useAnimatedStyle(() => ({
    width: (width.value + "%") as `${number}%`,
  }));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: value }}
      style={{
        height: 5,
        backgroundColor: c.border,
        borderRadius: 4,
        overflow: "hidden",
        flex: 1,
      }}
    >
      <Animated.View
        style={[{ height: 5, borderRadius: 4, backgroundColor: c.primary }, a]}
      />
    </View>
  );
}
export function Choice({
  title,
  body,
  selected,
  onPress,
  icon: Icon = Utensils,
  tint,
}: {
  title: string;
  body?: string;
  selected: boolean;
  onPress: () => void;
  icon?: LucideIcon;
  /** Accent color for the icon tile. */
  tint?: string;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      aria-checked={selected}
      onPress={() => {
        void Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      style={({ pressed }) => ({
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderRadius: 20,
        borderWidth: 2,
        borderColor: selected ? c.primary : "transparent",
        backgroundColor: c.surface,
        minHeight: 72,
        justifyContent: "center",
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <Row style={{ gap: 14 }}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: selected
              ? (tint ?? c.primary)
              : tint
                ? tint + "1F"
                : c.soft,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon
            size={22}
            color={
              selected ? (tint ? "#FFFFFF" : c.onPrimary) : (tint ?? c.text)
            }
            strokeWidth={1.8}
          />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <T bold size={17}>
            {title}
          </T>
          {body ? (
            <T muted size={14}>
              {body}
            </T>
          ) : null}
        </View>
        <View
          style={{
            width: 24,
            height: 24,
            borderRadius: 12,
            borderWidth: selected ? 7 : 1.5,
            borderColor: selected ? c.primary : c.border,
            backgroundColor: c.surface,
          }}
        />
      </Row>
    </Pressable>
  );
}
