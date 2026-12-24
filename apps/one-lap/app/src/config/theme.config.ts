/**
 * The phone's status bar: white on the navy at the top of every screen. The one place in `src` with a colour value
 * (eslint `noRawColors` exempts this file), because the status bar takes a hex colour and not a token.
 */
export const STATUS_BAR = { light: true, backgroundColor: '#14323C' } as const
