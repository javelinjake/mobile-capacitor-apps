/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { COUNCIL, PROPS } from '@/components/palette'
import { STATUS_BAR_COLOR } from '@/config/theme.config'

const css = readFileSync('src/assets/base.css', 'utf8')

function token(name: string): string | undefined {
  return css.match(new RegExp(`--color-${name}: (#[0-9A-Fa-f]{6});`))?.[1]?.toUpperCase()
}

/** How far apart two colours are to read, from 1 (the same) to 21 (black on white). */
function contrast(one: string, other: string): number {
  const [dark, light] = [one, other].map((hex) => {
    const [r, g, b] = [1, 3, 5].map((at) => {
      const part = Number.parseInt(hex.slice(at, at + 2), 16) / 255
      return part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
  }).sort((a, b) => a - b)
  return (light! + 0.05) / (dark! + 0.05)
}

// The pictures need real colours and the screens use tokens. This keeps the two the same blue.
it('draws the pictures in the same colours as the screens', () => {
  const { white, ...shared } = COUNCIL
  for (const [name, colour] of Object.entries(shared))
    expect(token(name), name).toBe(colour)
  expect(white).toBe('#FFFFFF')
  expect(STATUS_BAR_COLOR.toUpperCase()).toBe(COUNCIL.chamber)
  expect(PROPS.cloth).toBe(COUNCIL.stamp)
})

// The spec asks for 4.5 to 1 on everything anybody has to read.
it('keeps every pair of colours that carries words easy to read', () => {
  const { chamber, corridor, shade, ink, paper, newsprint, mustard, stamp, pencil, white } = COUNCIL
  const pairs = [[white, chamber], [white, corridor], [white, shade], [ink, paper], [ink, newsprint], [ink, mustard], [ink, white], [stamp, paper], [pencil, paper], [pencil, newsprint]] as const
  for (const [words, behind] of pairs)
    expect(contrast(words, behind), `${words} on ${behind}`).toBeGreaterThanOrEqual(4.5)
})
