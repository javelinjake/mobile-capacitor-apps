/** The scene's own colours. three.js takes colour values, not CSS tokens; the ground's are in `strata.ts`. */
export const PALETTE = {
  /** Behind the app while it starts, and the status bar. The theme's base-100. */
  background: '#16203a',
  garden: { high: '#4fb0ea', low: '#d8f1fb', haze: '#bfe3f2' },
  moon: { high: '#0b0d1c', low: '#22264a', haze: '#15172c' },
  sun: '#fff1d6',
  skyLight: '#dcefff',
  groundLight: '#b58c62',
  /** Down the hole the light is lanterns and his own lamp. */
  lampLight: '#ffd9a0',
  lampAbove: '#a9bbe8',
  lampBelow: '#8a5a3c',
  beam: '#ff5fd0',
  spark: '#ffe08a',
  gold: '#ffd23c',
  dust: '#e8d6bd',
  water: '#2f9fd0',
  rope: '#e9d29c',
  cave: '#171320',
  sea: { high: '#0b5f86', low: '#37c4d8' },
  space: { high: '#05060f', low: '#1c1d46' },
} as const
