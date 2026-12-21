import type { Theme } from '@ld/roomsnug-content/themes'
import { setStatusBarAppearance } from '@ld/native'
import { getTheme, themeIdFor } from '@ld/roomsnug-content/themes'

/** The CSS variables a theme sets. Components read only these (through the DaisyUI theme) plus ink and the surface. */
export function themeVariables(theme: Theme): Record<string, string> {
  const pattern = theme.pattern.kind === 'dots'
    ? {
        '--rs-pattern': `radial-gradient(${theme.pattern.color} ${theme.pattern.dot}px, transparent ${theme.pattern.dot + 0.5}px)`,
        '--rs-pattern-size': `${theme.pattern.gap}px ${theme.pattern.gap}px`,
      }
    : { '--rs-pattern': 'none', '--rs-pattern-size': 'auto' }
  return {
    '--rs-ground': theme.ground,
    '--rs-accent': theme.accent,
    '--rs-on-accent': theme.onAccent,
    '--rs-tile-1': theme.tile1,
    '--rs-tile-2': theme.tile2,
    '--rs-tile-3': theme.tile3,
    ...pattern,
  }
}

/** Puts a theme on the page, and on the phone's status bar and browser bar. */
export function applyTheme(theme: Theme, root: HTMLElement = document.documentElement) {
  for (const [name, value] of Object.entries(themeVariables(theme)))
    root.style.setProperty(name, value)
  root.dataset.roomTheme = theme.id
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.ground)
  void setStatusBarAppearance({ light: false, backgroundColor: theme.ground })
}

/** The theme for a room, or for today's date (Christmas in the run-up) when there is no room yet. */
export function themeFor(themeId?: string | null): Theme {
  return getTheme(themeId ?? themeIdFor(Date.now()))
}
