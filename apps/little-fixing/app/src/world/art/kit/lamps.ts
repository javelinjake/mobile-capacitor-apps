import type { Brush } from '../paint'
import type { Tone } from './colours'
import { box, outlined, picture, PLUM, shade } from '../paint'
import { tones } from './colours'
import { oval } from './shapes'

/**
 * Lamps. Each has a twin, `...Lit`, that paints only its glass with the bulb on: put it in `paintLit`, at the same
 * place. Then give the place a glow there.
 */

/** A lamp on a stand, 16 by 43, feet at the bottom: the one in your bedroom. */
export function paintFloorLamp({ tone = 'cream', stand = 'iron' }: { tone?: Tone, stand?: Tone } = {}) {
  return picture(16, 43, (brush) => {
    const metal = tones(stand)
    shade(brush, 1, 40, 14, 3)
    outlined(brush, metal.shade, 3, 37, 10, 5)
    box(brush, PLUM, 6, 12, 4, 26)
    box(brush, metal.main, 7, 12, 2, 26)
    lampshade(brush, 0, 0, 16, 14, tone)
  })
}

/** `x`, `y` is the top left of the lamp's picture. */
export function floorLampLit(brush: Brush, x: number, y: number) {
  glass(brush, x, y, 16, 14)
}

/** A lamp for a table, 12 by 17, no shadow. */
export function paintTableLamp({ tone = 'cream', base = 'yellow' }: { tone?: Tone, base?: Tone } = {}) {
  return picture(12, 17, (brush) => {
    outlined(brush, tones(base).main, 2, 9, 8, 8)
    box(brush, tones(base).light, 3, 11, 2, 4)
    box(brush, tones(base).shade, 7, 11, 2, 5)
    lampshade(brush, 0, 0, 12, 10, tone)
  })
}

/** `x`, `y` is the top left of the lamp's picture. */
export function tableLampLit(brush: Brush, x: number, y: number) {
  glass(brush, x, y, 12, 10)
}

function lampshade(brush: Brush, x: number, y: number, wide: number, tall: number, tone: Tone) {
  const { light, main, shade: dark } = tones(tone)
  // Narrower at the top.
  box(brush, PLUM, x + 3, y, wide - 6, 1)
  box(brush, PLUM, x + 2, y + 1, wide - 4, Math.floor(tall / 2))
  box(brush, PLUM, x + 1, y + 3, wide - 2, tall - 4)
  outlined(brush, main, x, y + Math.floor(tall / 2) + 1, wide, tall - Math.floor(tall / 2) - 1)
  box(brush, main, x + 3, y + 1, wide - 6, 3)
  box(brush, main, x + 2, y + 3, wide - 4, tall - 5)
  box(brush, light, x + 4, y + 2, 3, tall - 5)
  box(brush, dark, x + 1, y + tall - 3, wide - 2, 2)
}

function glass(brush: Brush, x: number, y: number, wide: number, tall: number) {
  box(brush, '#FFE9A8', x + 3, y + 1, wide - 6, 3)
  box(brush, '#FFE9A8', x + 2, y + 3, wide - 4, tall - 6)
  box(brush, '#FFE9A8', x + 1, y + Math.floor(tall / 2) + 2, wide - 2, tall - Math.floor(tall / 2) - 5)
  box(brush, '#FFFBE8', x + 4, y + 3, Math.floor(wide / 2) - 2, tall - 7)
}

/** A lamp hanging on its flex over a table or a counter, 16 by `drop + 10`. Hang it `over` everything. */
export function paintHangingLamp({ tone = 'teal', drop = 16 }: { tone?: Tone, drop?: number } = {}) {
  return picture(16, drop + 10, (brush) => {
    const { light, main, shade: dark } = tones(tone)
    box(brush, PLUM, 7, 0, 2, drop)
    outlined(brush, main, 5, drop - 3, 6, 5)
    outlined(brush, main, 2, drop, 12, 6)
    outlined(brush, main, 0, drop + 3, 16, 6)
    box(brush, main, 3, drop + 1, 10, 4)
    box(brush, light, 3, drop + 1, 3, 4)
    box(brush, light, 1, drop + 4, 3, 3)
    box(brush, dark, 1, drop + 7, 14, 1)
    box(brush, '#FFF3DC', 5, drop + 8, 6, 2)
  })
}

/** `y` is the top of the lamp's picture, and `drop` the same as the lamp's. */
export function hangingLampLit(brush: Brush, x: number, y: number, { drop = 16 }: { drop?: number } = {}) {
  box(brush, '#FFE9A8', x + 4, y + drop + 8, 8, 2)
  box(brush, '#FFFBE8', x + 6, y + drop + 8, 4, 1)
}

/** A lamp on the wall, 12 by 14. Painted on. */
export function wallLamp(brush: Brush, x: number, y: number, { tone = 'cream' }: { tone?: Tone } = {}) {
  outlined(brush, tones('brass').main, x + 4, y + 8, 4, 6)
  lampshade(brush, x, y, 12, 10, tone)
}

/** The same place as the lamp. */
export function wallLampLit(brush: Brush, x: number, y: number) {
  glass(brush, x, y, 12, 10)
}

/** A long tube along a ceiling, `wide` by 6: the garage and the works. Painted on, high on the wall. */
export function stripLight(brush: Brush, x: number, y: number, wide = 40) {
  outlined(brush, '#98A1B3', x, y, wide, 4)
  outlined(brush, '#EEF2F6', x + 2, y + 2, wide - 4, 4)
}

/** The same place and width as the tube. */
export function stripLightLit(brush: Brush, x: number, y: number, wide = 40) {
  box(brush, '#F4FBFF', x + 3, y + 3, wide - 6, 2)
}

/** Coloured bulbs along a wire, `wide` across: the arcade and the pier. `frame` is 0 or 1, for bulbs that take turns. Put it in `paintLit` as well. */
export function bulbs(brush: Brush, x: number, y: number, wide: number, { frame = 0, colours = ['#FFE08A', '#FF9A86', '#8FEBD8', '#FFFFFF'] }: { frame?: number, colours?: readonly string[] } = {}) {
  for (let across = 0; across < wide; across += 6) {
    const bulb = across / 6
    box(brush, bulb % 2 === frame % 2 ? colours[bulb % colours.length]! : '#8B83B0', x + across, y, 2, 2)
  }
}

/** A round pool of light on a floor, for a lamp that is on by day as well. Paint it under everything. */
export function poolOfLight(brush: Brush, x: number, y: number, wide: number, tall: number) {
  oval(brush, 'rgba(255, 233, 168, 0.16)', x, y, wide, tall)
  oval(brush, 'rgba(255, 233, 168, 0.16)', x + Math.round(wide * 0.15), y + Math.round(tall * 0.15), Math.round(wide * 0.7), Math.round(tall * 0.7))
}
