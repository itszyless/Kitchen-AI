import { createContext, useContext } from "react";
import { useWindowDimensions } from "react-native";
import { tokens } from "./tokens";

/** Space a floating tab bar covers at the bottom of a screen. */
export const TabBarInset = createContext(0);
/** Horizontal space taken by the desktop sidebar. */
export const SidebarInset = createContext(0);

/** Breakpoints for phones, tablets and desktop browsers. */
export function useLayout() {
  const { width, height } = useWindowDimensions();
  const sidebar = useContext(SidebarInset);
  const content = width - sidebar;
  return {
    width: content,
    height,
    /** Sidebar navigation and multi-column pages. */
    desktop: width >= 960,
    /** Room for two columns inside the page. */
    wide: content >= 760,
    /** Page width inside its maximum. */
    page: Math.min(content, tokens.layout.wide),
  };
}
/** Whether this window gets the desktop sidebar. */
export const isDesktopWidth = (width: number) => width >= 960;
