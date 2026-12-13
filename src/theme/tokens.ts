export const brand = {
  name: "Kitchen AI",
  tagline: "Your ingredients. Something brilliant.",
};
export const tokens = {
  /** 4-point grid. Screens use 20 side padding and 28 between sections. */
  space: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48, page: 20, section: 28 },
  radius: { sm: 12, md: 18, lg: 24, xl: 30, pill: 999 },
  type: {
    caption: 12,
    secondary: 14,
    body: 16,
    headline: 18,
    title: 22,
    largeTitle: 32,
    display: 40,
  },
  font: { regular: "400", medium: "600", bold: "700" },
  motion: {
    quick: 140,
    normal: 240,
    spring: { damping: 18, stiffness: 260, mass: 0.7 },
  },
  icon: { sm: 18, md: 24, lg: 32 },
  control: { button: 56, touch: 44 },
  shadow: {
    /** Cards on the grey canvas: barely there, separation comes from the canvas. */
    card: { boxShadow: "0px 1px 2px rgba(16,16,20,0.04), 0px 6px 20px rgba(16,16,20,0.04)" },
    /** One featured element per screen. */
    raised: { boxShadow: "0px 10px 30px rgba(16,16,20,0.10)" },
    none: {},
  },
};
/**
 * Grouped layout: `bg` is the soft grey canvas, `surface` the white cards on it.
 * `fill` is a quiet grey for things inside a card (icon tiles, inputs, tracks).
 */
export const palettes = {
  light: {
    bg: "#F3F3F6",
    surface: "#FFFFFF",
    fill: "#F2F2F5",
    text: "#0E0E11",
    muted: "#74747B",
    primary: "#0E0E11",
    onPrimary: "#FFFFFF",
    soft: "#EAEAEF",
    accent: "#FF6A2B",
    border: "#E7E7EC",
    danger: "#D7353F",
    success: "#1F9D55",
    warning: "#B7791F",
    nav: "#FFFFFF",
    ink: "#0E0E11",
  },
  dark: {
    bg: "#0D0D10",
    surface: "#1B1B1F",
    fill: "#26262B",
    text: "#F6F6F7",
    muted: "#A3A3AB",
    primary: "#F6F6F7",
    onPrimary: "#111114",
    soft: "#2E2E34",
    accent: "#FF8A55",
    border: "#2C2C32",
    danger: "#FF8590",
    success: "#6FD69B",
    warning: "#F2C46F",
    nav: "#1B1B1F",
    ink: "#0D0D10",
  },
};
