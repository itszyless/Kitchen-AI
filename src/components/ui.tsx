import { PropsWithChildren, ReactNode, Children, Ref, useState } from "react";
import { AppIcon } from "./app-icon";
import {
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Pressable,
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
  withTiming,
} from "react-native-reanimated";
import { useEffect } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  ChevronRight,
  Search,
  LucideIcon,
  Utensils,
} from "lucide-react-native";
import { router } from "expo-router";
import * as Haptics from "@/services/haptics";
import { useTheme } from "@/theme/useTheme";
import { useTranslate } from "@/i18n";
import { tokens } from "@/theme/tokens";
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
export function Screen({
  children,
  style,
  footer,
  scrollRef,
  title,
  subtitle,
  right,
  tab = false,
}: PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
  footer?: ReactNode;
  scrollRef?: Ref<ScrollView>;
  /** Large page title, shown with an optional subtitle and right-hand actions. */
  title?: string;
  subtitle?: string;
  right?: ReactNode;
  /** A tab screen: leaves room for the tab bar. */
  tab?: boolean;
}>) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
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
            paddingTop: Math.max(insets.top, 20) + 6,
            paddingHorizontal: tokens.space.page,
            paddingBottom: tab ? 36 : 40,
            gap: 24,
            width: "100%",
            maxWidth: 600,
            alignSelf: "center",
          },
          style,
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {title ? (
          <Header title={title} subtitle={subtitle} right={right} />
        ) : null}
        {children}
      </ScrollView>
      {footer ? (
        <View
          style={{
            paddingHorizontal: 20,
            paddingTop: 12,
            paddingBottom: Math.max(insets.bottom, 16),
            borderTopWidth: StyleSheet.hairlineWidth,
            borderColor: c.border,
            backgroundColor: c.surface,
            width: "100%",
            maxWidth: 600,
            alignSelf: "center",
            gap: 8,
          }}
        >
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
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
  icon: Icon,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
  /** Red, for destructive actions. With secondary: red text on a light tint. */
  danger?: boolean;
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
          if (!reduce)
            scale.set(withTiming(0.97, { duration: tokens.motion.quick }));
        }}
        onPressOut={() => {
          scale.set(withTiming(1, { duration: tokens.motion.quick }));
        }}
        onPress={() => {
          void Haptics.selectionAsync().catch(() => {});
          onPress();
        }}
        style={({ pressed }) => ({
          backgroundColor: disabled
            ? c.dark
              ? "#3A3A3F"
              : "#D1D1D6"
            : danger
              ? secondary
                ? c.dark
                  ? "#3A1E20"
                  : "#FDECEC"
                : DANGER
              : secondary
                ? c.surface
                : c.primary,
          borderWidth: secondary && !danger && !disabled ? 1 : 0,
          borderColor: c.border,
          borderRadius: 999,
          minHeight: 56,
          paddingHorizontal: 22,
          paddingVertical: 15,
          alignItems: "center",
          justifyContent: "center",
          opacity: pressed && !disabled ? 0.88 : 1,
        })}
      >
        <Row style={{ gap: 8 }}>
          {Icon ? <Icon size={20} color={fg} strokeWidth={2} /> : null}
          <T bold size={17} style={{ color: fg, textAlign: "center" }}>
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
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  active?: boolean;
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
          backgroundColor: c.surface,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: c.border,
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
            borderWidth: 1,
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
          accessibilityLabel={visible ? "Hide password" : "Show password"}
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
  const [focused, setFocused] = useState(false);
  return (
    <Row
      style={{
        backgroundColor: c.surface,
        borderRadius: 16,
        paddingLeft: 16,
        gap: 4,
        borderWidth: 1,
        borderColor: focused ? c.text : c.border,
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
        style={{ flex: 1, borderWidth: 0, backgroundColor: "transparent" }}
      />
    </Row>
  );
}
export function Back({ title }: { title: string }) {
  return (
    <Row>
      <IconButton
        icon={ArrowLeft}
        label="Go back"
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace("/")
        }
      />
      <T bold size={17} style={{ flex: 1 }} numberOfLines={1}>
        {title}
      </T>
    </Row>
  );
}
export function Panel({ children }: PropsWithChildren) {
  const c = useTheme();
  return (
    <View
      style={{
        padding: 20,
        gap: 10,
        borderRadius: tokens.radius.lg,
        backgroundColor: c.surface,
        ...tokens.shadow.card,
      }}
    >
      {children}
    </View>
  );
}
export function Empty({ title, body }: { title: string; body: string }) {
  const c = useTheme();
  return (
    <View style={{ paddingVertical: 36, gap: 12, alignItems: "center" }}>
      <View
        style={{
          width: 76,
          height: 76,
          borderRadius: 38,
          backgroundColor: c.surface,
          ...tokens.shadow.card,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Utensils color={c.primary} size={32} strokeWidth={1.8} />
      </View>
      <T bold size={22} style={{ textAlign: "center" }}>
        {title}
      </T>
      <T muted style={{ textAlign: "center", maxWidth: 300 }}>
        {body}
      </T>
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
    <Row style={{ justifyContent: "space-between", marginBottom: -8 }}>
      <T bold size={20} style={{ flex: 1, letterSpacing: -0.4 }}>
        {title}
      </T>
      {action ? (
        <Pressable
          accessibilityRole="button"
          onPress={onPress}
          hitSlop={8}
          style={({ pressed }) => ({
            minHeight: 44,
            justifyContent: "center",
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Row style={{ gap: 2 }}>
            <T size={15} style={{ color: c.muted, fontWeight: "600" }}>
              {action}
            </T>
            <ChevronRight size={16} color={c.muted} strokeWidth={2.4} />
          </Row>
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
        height: 4,
        backgroundColor: c.soft,
        borderRadius: 4,
        overflow: "hidden",
        flex: 1,
      }}
    >
      <Animated.View
        style={[{ height: 4, borderRadius: 4, backgroundColor: c.primary }, a]}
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
        paddingHorizontal: 18,
        paddingVertical: 16,
        borderRadius: 20,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? c.primary : c.border,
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
                : c.fill,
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

/** Large page title with an optional subtitle and actions on the right. */
export function Header({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <Row
      style={{
        justifyContent: "space-between",
        alignItems: "flex-end",
        gap: 12,
      }}
    >
      <View style={{ flex: 1, gap: 2 }}>
        {subtitle ? (
          <T muted size={14} style={{ fontWeight: "600" }}>
            {subtitle}
          </T>
        ) : null}
        <T
          size={32}
          style={{ fontWeight: "800", letterSpacing: -1 }}
          numberOfLines={1}
        >
          {title}
        </T>
      </View>
      {right ? <Row style={{ gap: 6 }}>{right}</Row> : null}
    </Row>
  );
}

/** White card on the grey canvas. Pressable when `onPress` is given. */
export function Card({
  children,
  onPress,
  style,
  padding = 18,
  raised = false,
  label,
}: PropsWithChildren<{
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  padding?: number;
  raised?: boolean;
  label?: string;
}>) {
  const c = useTheme();
  const base: ViewStyle = {
    backgroundColor: c.surface,
    borderRadius: tokens.radius.lg,
    padding,
    gap: 12,
    ...(c.dark
      ? { borderWidth: StyleSheet.hairlineWidth, borderColor: c.border }
      : null),
    ...(raised ? tokens.shadow.raised : tokens.shadow.card),
  };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        void Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      style={({ pressed }) => [
        base,
        {
          transform: [{ scale: pressed ? 0.985 : 1 }],
          opacity: pressed ? 0.96 : 1,
        },
        style,
      ]}
    >
      {children}
    </Pressable>
  );
}

/** Round icon tile used in rows and cards. */
export function IconTile({
  icon: Icon,
  tint,
  size = 44,
  solid = false,
}: {
  icon: LucideIcon;
  tint?: string;
  size?: number;
  solid?: boolean;
}) {
  const c = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: solid
          ? (tint ?? c.primary)
          : tint
            ? tint + "1F"
            : c.fill,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon
        size={Math.round(size * 0.48)}
        color={solid ? (tint ? "#FFFFFF" : c.onPrimary) : (tint ?? c.text)}
        strokeWidth={2}
      />
    </View>
  );
}

/** A grouped list: one card with hairline dividers between rows. */
export function List({ children }: PropsWithChildren) {
  const c = useTheme();
  const items = Children.toArray(children).filter(Boolean);
  return (
    <View
      style={{
        backgroundColor: c.surface,
        borderRadius: tokens.radius.lg,
        overflow: "hidden",
        ...(c.dark
          ? { borderWidth: StyleSheet.hairlineWidth, borderColor: c.border }
          : null),
        ...tokens.shadow.card,
      }}
    >
      {items.map((child, i) => (
        <View key={i}>
          {i ? (
            <View
              style={{
                height: StyleSheet.hairlineWidth,
                backgroundColor: c.border,
                marginLeft: 16,
              }}
            />
          ) : null}
          {child}
        </View>
      ))}
    </View>
  );
}

/** Row inside a List: icon tile, title, optional subtitle, right content and chevron. */
export function ListRow({
  icon,
  tint,
  title,
  subtitle,
  right,
  onPress,
  chevron = !!onPress,
  original = false,
}: {
  icon?: LucideIcon;
  tint?: string;
  title: string;
  subtitle?: string;
  right?: ReactNode;
  onPress?: () => void;
  chevron?: boolean;
  original?: boolean;
}) {
  const c = useTheme();
  const body = (
    <Row
      style={{
        gap: 14,
        paddingHorizontal: 16,
        paddingVertical: 13,
        minHeight: 62,
      }}
    >
      {icon ? <IconTile icon={icon} tint={tint} size={40} /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <T
          size={16}
          style={{ fontWeight: "600" }}
          numberOfLines={1}
          original={original}
        >
          {title}
        </T>
        {subtitle ? (
          <T muted size={13} numberOfLines={2} original={original}>
            {subtitle}
          </T>
        ) : null}
      </View>
      {right}
      {chevron ? (
        <ChevronRight size={18} color={c.muted} strokeWidth={2.2} />
      ) : null}
    </Row>
  );
  if (!onPress) return body;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        void Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      style={({ pressed }) => ({
        backgroundColor: pressed ? c.fill : "transparent",
      })}
    >
      {body}
    </Pressable>
  );
}

/** Small rounded label, e.g. "20 min". */
export function Pill({
  icon: Icon,
  label,
  tint,
  original = false,
}: {
  icon?: LucideIcon;
  label: string;
  tint?: string;
  original?: boolean;
}) {
  const c = useTheme();
  return (
    <Row
      style={{
        gap: 5,
        backgroundColor: tint ? tint + "1A" : c.fill,
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 5,
        alignSelf: "flex-start",
      }}
    >
      {Icon ? (
        <Icon size={14} color={tint ?? c.text} strokeWidth={2.2} />
      ) : null}
      <T
        size={13}
        original={original}
        style={{ fontWeight: "600", color: tint ?? c.text }}
      >
        {label}
      </T>
    </Row>
  );
}
