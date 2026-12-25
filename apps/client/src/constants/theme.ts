/**
 * Second Brain color tokens. Dark and light schemes share the same roles.
 * Legacy keys (`text`, `background`, `backgroundElement`, `backgroundSelected`,
 * `textSecondary`) stay so existing themed components keep working.
 */

import "@/global.css";

import { Platform } from "react-native";

const dark = {
  background: "#0F172A",
  backgroundElement: "#1E293B",
  backgroundSelected: "#283548",
  borderActive: "#818CF8",
  borderSubtle: "#334155",
  brand: "#6366F1",
  brandLight: "#818CF8",
  brandTint: "rgba(99, 102, 241, 0.16)",
  canvas: "#0F172A",
  canvasDeep: "#090D16",
  captureIcon: "#A5B4FC",
  capturePill: "#2A2F54",
  card: "#1E293B",
  dockShadow: "0 8px 24px rgba(99, 102, 241, 0.35)",
  elevated: "#283548",
  indexedBg: "rgba(16, 185, 129, 0.15)",
  indexedText: "#34D399",
  onBrand: "#FFFFFF",
  pendingBg: "rgba(245, 158, 11, 0.15)",
  pendingText: "#FBBF24",
  scrim: "#090D16",
  text: "#F8FAFC",
  textMuted: "#64748B",
  textSecondary: "#CBD5E1",
  waveformPlayed: "#6366F1",
  waveformUnplayed: "#475569",
} as const;

const light = {
  background: "#F8FAFC",
  backgroundElement: "#FFFFFF",
  backgroundSelected: "#F1F5F9",
  borderActive: "#4F46E5",
  borderSubtle: "#CBD5E1",
  brand: "#6366F1",
  brandLight: "#4F46E5",
  brandTint: "rgba(99, 102, 241, 0.16)",
  canvas: "#F8FAFC",
  canvasDeep: "#E2E8F0",
  captureIcon: "#4F46E5",
  capturePill: "#E0E7FF",
  card: "#FFFFFF",
  dockShadow: "0 8px 24px rgba(99, 102, 241, 0.22)",
  elevated: "#F1F5F9",
  indexedBg: "rgba(16, 185, 129, 0.15)",
  indexedText: "#047857",
  onBrand: "#FFFFFF",
  pendingBg: "rgba(245, 158, 11, 0.15)",
  pendingText: "#92400E",
  scrim: "rgba(15, 23, 42, 0.40)",
  text: "#0F172A",
  textMuted: "#475569",
  textSecondary: "#334155",
  waveformPlayed: "#6366F1",
  waveformUnplayed: "#94A3B8",
} as const;

export const Colors = { dark, light } as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: "system-ui",
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: "ui-serif",
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: "ui-rounded",
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "var(--font-display)",
    serif: "var(--font-serif)",
    rounded: "var(--font-rounded)",
    mono: "var(--font-mono)",
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Space = {
  chipGap: 8,
  stackCards: 12,
  cardPadding: 14,
  screenX: 16,
} as const;

export const Radius = {
  input: 12,
  card: 16,
  sheet: 24,
  pill: 9999,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
