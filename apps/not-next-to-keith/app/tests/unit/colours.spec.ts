/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { PROPS, ROOM } from '@/components/faces/palette'
import { STATUS_BAR_COLOR } from '@/config/theme.config'

const css = readFileSync('src/assets/base.css', 'utf8')

function token(name: string): string | undefined {
  return css.match(new RegExp(`--color-${name}: (#[0-9A-Fa-f]{6});`))?.[1]?.toUpperCase()
}

// The pictures need real colours and the screens use tokens. This keeps the two the same green.
it('draws the pictures in the same colours as the screens', () => {
  expect(token('marquee')).toBe(ROOM.marquee)
  expect(token('light-marquee')).toBe(ROOM.lightMarquee)
  expect(token('evening')).toBe(ROOM.evening)
  expect(token('tablecloth')).toBe(ROOM.tablecloth)
  expect(token('coral')).toBe(ROOM.coral)
  expect(token('candle')).toBe(ROOM.candle)
  expect(token('blush')).toBe(ROOM.blush)
  expect(token('mint')).toBe(ROOM.mint)
  expect(token('clash')).toBe(ROOM.clash)
  expect(token('ink')).toBe(ROOM.ink)
  expect(token('frame')).toBe(PROPS.wood)
  expect(STATUS_BAR_COLOR.toUpperCase()).toBe(ROOM.marquee)
})
