export const brand = {
  name: "Kitchen AI",
  tagline: "Your ingredients. Something brilliant.",
};
export const tokens = {
  space: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 },
  radius: { sm: 10, md: 16, lg: 24, pill: 999 },
  type: {
    caption: 12,
    secondary: 14,
    body: 16,
    headline: 18,
    title: 24,
    largeTitle: 30,
    display: 34,
  },
  font: { regular: "400", medium: "600", bold: "700" },
  motion: {
    quick: 140,
    normal: 240,
    spring: { damping: 18, stiffness: 260, mass: 0.7 },
  },
  icon: { sm: 18, md: 24, lg: 32 },
  control: { button: 56, touch: 44 },
  /** Cards sit on the canvas with a whisper of depth; only floating controls lift. */
  shadow: {
    card: {
      boxShadow:
        "0px 1px 2px rgba(17,17,19,0.04), 0px 6px 20px rgba(17,17,19,0.04)",
    },
    float: {
      boxShadow:
        "0px 2px 6px rgba(17,17,19,0.06), 0px 12px 32px rgba(17,17,19,0.14)",
    },
  },
  layout: { phone: 640, reading: 760, wide: 1120, sidebar: 248 },
};
/**
 * Three layers: `bg` is the canvas, `surface` is a card on it, `soft` is a fill
 * inside a card (icon tiles, secondary buttons, tracks). Colour comes from food
 * photos, macros and rewards, never from the chrome.
 */
export const palettes = {
  light: {
    bg: "#F5F5F7",
    surface: "#FFFFFF",
    soft: "#ECECF0",
    text: "#111113",
    muted: "#68686E",
    primary: "#111113",
    onPrimary: "#FFFFFF",
    accent: "#F4C44E",
    border: "#E3E3E8",
    danger: "#BB2438",
    success: "#26704A",
    warning: "#946013",
    glass: "rgba(255,255,255,0.78)",
    ink: "#111113",
  },
  dark: {
    bg: "#0E0F11",
    surface: "#1A1B1F",
    soft: "#292A30",
    text: "#F7F7F8",
    muted: "#A6A6AE",
    primary: "#F4F4F5",
    onPrimary: "#111113",
    accent: "#F4C44E",
    border: "#2E3036",
    danger: "#FF91A1",
    success: "#88D6AB",
    warning: "#F2C46F",
    glass: "rgba(32,33,38,0.78)",
    ink: "#101114",
  },
};
