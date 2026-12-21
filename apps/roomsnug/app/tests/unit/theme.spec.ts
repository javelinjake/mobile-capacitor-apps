import { themes } from '@ld/roomsnug-content/themes'
import { COUNTER_ICONS } from '@ld/ui'
import { describe, expect, it } from 'vitest'
import { themeVariables } from '@/lib/theme/apply-theme'
import { counterLook } from '@/lib/theme/counters'

describe('theme variables', () => {
  it.each(themes.map(theme => [theme.id, theme] as const))('sets every token for %s', (_id, theme) => {
    const variables = themeVariables(theme)
    for (const name of ['--rs-ground', '--rs-accent', '--rs-on-accent', '--rs-tile-1', '--rs-tile-2', '--rs-tile-3', '--rs-pattern', '--rs-pattern-size'])
      expect(variables[name], name).toBeTruthy()
  })
})

describe('counters', () => {
  it.each(themes.map(theme => [theme.id, theme] as const))('draws every icon %s names', (_id, theme) => {
    for (const icon of theme.icons)
      expect(COUNTER_ICONS, icon.id).toContain(icon.id)
  })

  it('looks up a picture and a colour in the room\'s theme, and never throws for a stray number', () => {
    const look = counterLook('christmas', 1, 2)
    expect(look.icon).toBe('star')
    expect(look.color).toBe('#FFC83D')
    expect(counterLook('christmas', 99, 99).icon).toBe('tree')
  })
})
