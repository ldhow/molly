/**
 * Deep water and lamplight. The surfaces are the teal of an unlit tank; amber
 * is the one warm colour, and it means "do this" or "coins". Cream text rather
 * than white, to sit with the ink-and-paper look of the fish.
 */
export const palette = {
  // water scene
  waterTop: "#0b3a5c",
  waterMid: "#063049",
  waterBottom: "#02131f",
  sand: "#c9b48a",
  sandShadow: "#8f7d5c",

  // app surfaces
  bg: "#0a2430",
  surface: "#10323f",
  surfaceAlt: "#18424f",
  border: "#1f4a58",
  scrim: "rgba(5, 22, 30, 0.72)",

  // text
  text: "#f6f1e3",
  textDim: "#b3ccd0",
  textFaint: "#8bacb3",

  // semantic
  accent: "#ffc857",
  accentDark: "#c98a22",
  onAccent: "#33200a",
  aqua: "#6fd6cf",
  success: "#7fdca4",
  danger: "#ff8a78",
  dangerDark: "#b9483a",
  onDanger: "#3a0f08",
  warning: "#ffc857",
} as const;

/** Loaded in the root layout. Display type only; body text uses the system face. */
export const fonts = {
  display: "Baloo2_700Bold",
  displayHeavy: "Baloo2_800ExtraBold",
  displaySoft: "Baloo2_600SemiBold",
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 24,
  pill: 999,
} as const;

/** Apple and Google both ask for at least this much to tap. */
export const MIN_TAP = 48;
