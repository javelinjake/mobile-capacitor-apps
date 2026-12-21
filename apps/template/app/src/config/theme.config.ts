export type AppTheme = 'cmyk' | 'dracula'

export function isAppTheme(value: string | null): value is AppTheme {
  return value === 'cmyk' || value === 'dracula'
}

/**
 * The native status bar for each theme: light text on a dark page, and the page colour behind it. The one place in
 * `src` with colour values (eslint `noRawColors` exempts this file): the status bar takes a hex colour, not a token.
 */
export const STATUS_BAR: Record<AppTheme, { light: boolean, backgroundColor: string }> = {
  cmyk: { light: false, backgroundColor: '#ffffff' },
  dracula: { light: true, backgroundColor: '#111827' },
}
