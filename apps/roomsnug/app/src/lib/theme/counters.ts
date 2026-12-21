import { getTheme } from '@ld/roomsnug-content/themes'

/** What to draw for a player's counter in this room's theme: a picture and a colour. */
export interface CounterLook {
  icon: string
  iconName: string
  color: string
  colorName: string
}

export function counterLook(themeId: string | null | undefined, counter: number, color: number): CounterLook {
  const theme = getTheme(themeId)
  const icon = theme.icons[counter] ?? theme.icons[0]
  const swatch = theme.swatches[color] ?? theme.swatches[0]
  return { icon: icon.id, iconName: icon.name, color: swatch.color, colorName: swatch.name }
}
