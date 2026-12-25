import type { Brush } from '../paint'
import type { Tone } from './colours'
import { box, CORAL, CREAM, outlined, PLUM, scatter, shade, TEAL, YELLOW } from '../paint'
import { tones } from './colours'
import { writeMiddle } from './letters'
import { line, oval, roundThing } from './shapes'

/** Things that hang on a wall, painted straight on to it. `x`, `y` is always the top left. */

/** A clock that tells any time, 19 across unless you say. Bigger than 30 it is a station clock, with all its marks. */
export function clock(brush: Brush, x: number, y: number, { hours, minutes, size = 19, rim = 'navy', hasHourHand = true }: { hours: number, minutes: number, size?: number, rim?: Tone, hasHourHand?: boolean }) {
  const edge = size > 30 ? 3 : 2
  const middle = (size - 1) / 2
  roundThing(brush, tones(rim).main, x, y, size, size)
  oval(brush, '#FFF3DC', x + edge, y + edge, size - edge * 2, size - edge * 2)
  oval(brush, '#FFFDF4', x + edge + 1, y + edge, size - edge * 2 - 4, size - edge * 2 - 4)
  for (let mark = 0; mark < 12; mark++) {
    const isQuarter = mark % 3 === 0
    if (size < 27 && !isQuarter)
      continue
    const at = around(x, y, middle, mark / 12, middle - edge - 2)
    const thick = size > 30 && isQuarter ? 2 : 1
    box(brush, PLUM, at.x - (thick > 1 && at.x > x + middle ? 1 : 0), at.y - (thick > 1 && at.y > y + middle ? 1 : 0), thick, thick)
  }
  clockHands(brush, x, y, { hours, minutes, size, hasHourHand })
}

/** Only the hands, for a clock whose time moves: paint them over `clock` at the same place and size. */
export function clockHands(brush: Brush, x: number, y: number, { hours, minutes, size = 19, hasHourHand = true }: { hours: number, minutes: number, size?: number, hasHourHand?: boolean }) {
  const middle = (size - 1) / 2
  const from = { x: x + Math.floor(middle), y: y + Math.floor(middle) }
  const reach = middle - (size > 30 ? 3 : 2) - 2
  const thick = size > 30 ? 2 : 1
  if (hasHourHand) {
    const hour = around(x, y, middle, (hours % 12 + minutes / 60) / 12, reach * 0.55)
    line(brush, PLUM, from.x, from.y, hour.x, hour.y, thick)
  }
  const minute = around(x, y, middle, minutes / 60, reach * 0.95)
  line(brush, '#B23F3A', from.x, from.y, minute.x, minute.y, thick === 2 ? 2 : 1)
  box(brush, YELLOW, from.x, from.y, thick, thick)
}

/** A point on a circle, a part of the way round from the top. */
function around(x: number, y: number, middle: number, turn: number, reach: number) {
  const angle = turn * Math.PI * 2
  return { x: Math.round(x + middle + Math.sin(angle) * reach), y: Math.round(y + middle - Math.cos(angle) * reach) }
}

export type Subject = 'lighthouse' | 'boat' | 'hills' | 'flowers' | 'person' | 'tram' | 'stars' | 'certificate'

const SUBJECTS: Record<Subject, (brush: Brush, x: number, y: number, wide: number, tall: number) => void> = {
  lighthouse: (brush, x, y, wide, tall) => {
    box(brush, '#BFE6F7', x, y, wide, tall)
    box(brush, '#3FA3C4', x, y + tall - 4, wide, 4)
    const middle = x + Math.floor(wide / 2) - 1
    for (let band = 0; band < tall - 3; band += 2)
      box(brush, band % 4 === 0 ? CORAL : CREAM, middle, y + 1 + band, 3, 2)
    box(brush, '#2F8A57', middle - 3, y + tall - 3, 9, 3)
  },
  boat: (brush, x, y, wide, tall) => {
    box(brush, '#F7D9A8', x, y, wide, tall)
    box(brush, '#3FA3C4', x, y + tall - 5, wide, 5)
    const middle = x + Math.floor(wide / 2)
    box(brush, '#6E4530', middle, y + 1, 1, tall - 5)
    box(brush, CREAM, middle + 1, y + 2, 4, tall - 8)
    box(brush, CORAL, middle - 4, y + tall - 5, 10, 2)
    box(brush, '#D8F3F8', x + 1, y + tall - 2, 4, 1)
  },
  hills: (brush, x, y, wide, tall) => {
    box(brush, '#BFE6F7', x, y, wide, tall)
    oval(brush, '#79C267', x - 4, y + Math.floor(tall / 2), wide, tall)
    oval(brush, '#48B06E', x + Math.floor(wide / 3), y + Math.floor(tall * 0.6), wide, tall)
    box(brush, YELLOW, x + wide - 5, y + 2, 3, 3)
  },
  flowers: (brush, x, y, wide, tall) => {
    box(brush, '#FFF3DC', x, y, wide, tall)
    const middle = x + Math.floor(wide / 2)
    box(brush, '#48B06E', middle - 1, y + 4, 2, tall - 6)
    for (const [across, down, petal] of [[-4, 3, CORAL], [2, 2, '#F093B4'], [-1, 0, YELLOW]] as const)
      box(brush, petal, middle + across, y + down + 1, 3, 3)
    box(brush, '#4F8FCB', middle - 3, y + tall - 4, 6, 4)
  },
  person: (brush, x, y, wide, tall) => {
    box(brush, '#C9B78E', x, y, wide, tall)
    const middle = x + Math.floor(wide / 2)
    box(brush, '#5B4A52', middle - 3, y + 1, 6, 4)
    box(brush, '#E8D2A4', middle - 2, y + 3, 4, 5)
    box(brush, '#5B4A52', middle - 4, y + 8, 8, tall)
  },
  tram: (brush, x, y, wide, tall) => {
    box(brush, '#FFE1B0', x, y, wide, tall)
    box(brush, '#837D90', x, y + tall - 3, wide, 3)
    box(brush, '#2B8C7E', x + 2, y + tall - 7, wide - 4, 5)
    box(brush, CREAM, x + 2, y + tall - 10, wide - 4, 4)
    for (let pane = x + 3; pane < x + wide - 3; pane += 3)
      box(brush, '#6FA9C9', pane, y + tall - 9, 2, 2)
  },
  stars: (brush, x, y, wide, tall) => {
    box(brush, '#263557', x, y, wide, tall)
    for (let star = 0; star < wide * tall / 12; star++)
      box(brush, star % 3 === 0 ? '#FFE08A' : '#C9CBF0', x + Math.floor(scatter(star, 101) * wide), y + Math.floor(scatter(star, 102) * tall), 1, 1)
  },
  certificate: (brush, x, y, wide, tall) => {
    box(brush, '#FFFDF4', x, y, wide, tall)
    for (let row = 2; row < tall - 4; row += 2)
      box(brush, '#C9B78E', x + 2 + (row % 4), y + row, wide - 4 - (row % 4) * 2, 1)
    box(brush, CORAL, x + wide - 5, y + tall - 4, 3, 3)
  },
}

/** A picture in a frame, 20 by 18 unless you say. */
export function framed(brush: Brush, x: number, y: number, subject: Subject = 'boat', { wide = 20, tall = 18, frame = 'honey' }: { wide?: number, tall?: number, frame?: Tone } = {}) {
  const wood = tones(frame)
  shade(brush, x + 1, y + tall, wide - 2, 1, 0.18)
  outlined(brush, wood.main, x, y, wide, tall)
  box(brush, wood.light, x + 1, y + 1, wide - 2, 1)
  box(brush, wood.shade, x + 1, y + tall - 2, wide - 2, 1)
  brush.save()
  brush.beginPath()
  brush.rect(x + 3, y + 3, wide - 6, tall - 6)
  brush.clip()
  SUBJECTS[subject](brush, x + 3, y + 3, wide - 6, tall - 6)
  brush.restore()
}

/** Paper pinned up with no frame, as in your room: a poster. 18 by 22. */
export function poster(brush: Brush, x: number, y: number, subject: Subject = 'lighthouse') {
  outlined(brush, '#FFF3DC', x, y, 18, 22)
  brush.save()
  brush.beginPath()
  brush.rect(x + 3, y + 3, 12, 11)
  brush.clip()
  SUBJECTS[subject](brush, x + 3, y + 3, 12, 11)
  brush.restore()
  box(brush, '#C9B78E', x + 4, y + 16, 10, 1)
  box(brush, '#C9B78E', x + 5, y + 18, 8, 1)
}

/** A mirror. Oval it is 16 by 22; square, 20 by 24. */
export function mirror(brush: Brush, x: number, y: number, { shape = 'oval', frame = 'brass' }: { shape?: 'oval' | 'square', frame?: Tone } = {}) {
  const { main, shade: dark } = tones(frame)
  const [wide, tall] = shape === 'oval' ? [16, 22] : [20, 24]
  if (shape === 'oval') {
    roundThing(brush, main, x, y, wide, tall)
    oval(brush, dark, x + 2, y + 2, wide - 4, tall - 4)
    oval(brush, '#BFDDE8', x + 3, y + 3, wide - 6, tall - 6)
  }
  else {
    outlined(brush, main, x, y, wide, tall)
    box(brush, dark, x + 2, y + 2, wide - 4, tall - 4)
    box(brush, '#BFDDE8', x + 3, y + 3, wide - 6, tall - 6)
  }
  for (let glint = 0; glint < 6; glint++) {
    box(brush, '#F2FAFD', x + wide - 7 - glint, y + 6 + glint, 2, 1)
    box(brush, '#DFEFF5', x + wide - 6 - glint, y + 10 + glint, 1, 1)
  }
}

/** Coats on a row of hooks, `coats` by colour, 12 each and 28 tall. A null leaves a hook empty. */
export function coatHooks(brush: Brush, x: number, y: number, coats: readonly (Tone | null)[] = ['yellow', null, 'navy']) {
  const wide = coats.length * 12 + 4
  outlined(brush, tones('honey').shade, x, y, wide, 5)
  coats.forEach((tone, hook) => {
    const left = x + 3 + hook * 12
    box(brush, '#FFE08A', left + 4, y + 2, 2, 3)
    if (!tone)
      return
    const { light, main, shade: dark } = tones(tone)
    outlined(brush, main, left, y + 5, 10, 22)
    box(brush, PLUM, left, y + 5, 2, 2)
    box(brush, PLUM, left + 8, y + 5, 2, 2)
    box(brush, dark, left + 7, y + 8, 2, 18)
    box(brush, light, left + 1, y + 8, 1, 17)
    box(brush, dark, left + 4, y + 9, 1, 17)
    box(brush, '#FFE08A', left + 5, y + 12, 1, 1)
    box(brush, '#FFE08A', left + 5, y + 17, 1, 1)
  })
}

/** A cork board with notes on it, 40 by 26 unless you say. */
export function noticeboard(brush: Brush, x: number, y: number, { wide = 40, tall = 26, salt = 0 }: { wide?: number, tall?: number, salt?: number } = {}) {
  outlined(brush, tones('honey').shade, x, y, wide, tall)
  box(brush, '#D9AC76', x + 2, y + 2, wide - 4, tall - 4)
  for (let speck = 0; speck < wide * tall / 40; speck++)
    box(brush, '#C2925A', x + 3 + Math.floor(scatter(speck, 111) * (wide - 6)), y + 3 + Math.floor(scatter(speck, 112) * (tall - 6)), 1, 1)
  const papers = [CREAM, '#FFE9A8', '#D3EEF6', '#FBC9DB', CREAM]
  for (let column = 0; column * 10 + 12 < wide; column++) {
    for (let row = 0; row * 10 + 12 < tall; row++) {
      const left = x + 4 + column * 10 + Math.floor(scatter(column, row, salt + 113) * 3)
      const top = y + 4 + row * 10 + Math.floor(scatter(column, row, salt + 114) * 2)
      box(brush, 'rgba(32, 18, 58, 0.25)', left + 1, top + 1, 7, 8)
      box(brush, papers[Math.floor(scatter(column, row, salt + 115) * papers.length)]!, left, top, 7, 8)
      box(brush, '#A89880', left + 1, top + 3, 5, 1)
      box(brush, '#A89880', left + 1, top + 5, 3, 1)
      box(brush, [CORAL, TEAL, '#4B6BE0'][(column + row) % 3]!, left + 3, top, 1, 2)
    }
  }
}

/** A painted sign inside a shop, as wide as you say and 13 tall. */
export function wallSign(brush: Brush, words: string, x: number, y: number, wide: number, { tone = 'navy', ink = '#FFF3DC' }: { tone?: Tone, ink?: string } = {}) {
  outlined(brush, tones(tone).main, x, y, wide, 13)
  box(brush, tones(tone).light, x + 1, y + 1, wide - 2, 1)
  writeMiddle(brush, words, x, y + 4, wide, ink)
}

/** A menu in chalk, 40 by 28 unless you say. The words are real, so keep them short; the prices are only marks. */
export function chalkboard(brush: Brush, x: number, y: number, title: string, { wide = 40, tall = 28 }: { wide?: number, tall?: number } = {}) {
  outlined(brush, tones('honey').shade, x, y, wide, tall)
  box(brush, '#3B4A48', x + 2, y + 2, wide - 4, tall - 4)
  writeMiddle(brush, title, x, y + 4, wide, '#FFF3DC')
  for (let row = 11; row < tall - 4; row += 3) {
    box(brush, '#C9D2C6', x + 5, y + row, 10 + Math.floor(scatter(row, wide, 121) * (wide / 4)), 1)
    box(brush, '#FFE08A', x + wide - 10, y + row, 5, 1)
  }
}

/** The map of every star, 48 by 34, that Wren puts the pins in. `pins` runs from 0 to 40. */
export function starMap(brush: Brush, x: number, y: number, { pins = 0 }: { pins?: number } = {}) {
  outlined(brush, tones('honey').main, x, y, 48, 34)
  box(brush, '#263557', x + 2, y + 2, 44, 30)
  roundRing(brush, x + 10, y + 3, 28)
  box(brush, '#4F6FA8', x + 24, y + 3, 1, 28)
  box(brush, '#4F6FA8', x + 10, y + 17, 28, 1)
  for (let star = 0; star < 40; star++) {
    const starX = x + 4 + Math.floor(scatter(star, 131) * 40)
    const starY = y + 4 + Math.floor(scatter(star, 132) * 26)
    box(brush, '#C9CBF0', starX, starY, 1, 1)
    if (star < pins) {
      box(brush, [CORAL, YELLOW, '#48BDAA'][star % 3]!, starX, starY - 1, 2, 2)
    }
  }
}

function roundRing(brush: Brush, x: number, y: number, size: number) {
  oval(brush, '#4F6FA8', x, y, size, size)
  oval(brush, '#2C3F68', x + 1, y + 1, size - 2, size - 2)
}
