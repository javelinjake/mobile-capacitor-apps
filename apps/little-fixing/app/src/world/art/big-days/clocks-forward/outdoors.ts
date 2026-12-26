import type { Brush } from '../../paint'
import type { CloseUp, Spot } from './parts'
import { clocksGame as game } from '@ld/little-fixing-core'
import { writeMiddle } from '../../kit/letters'
import { line, oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, PLUM, YELLOW } from '../../paint'
import { bigWide, digits, paintKey, round, writeBig, writeBigMiddle } from './parts'

/** The sundial, the departures board, and the tide clock, close to. */

const STONE = { light: '#E2DCCB', main: '#C9C1AE', dark: '#9C9484', darkest: '#77705F' }
const CARVED: Record<string, string> = { sun: 'I GO BY THE SUN', first: 'I WAS HERE FIRST', asked: 'NOBODY ASKED ME', sunny: 'SUNNY HOURS ONLY' }
/** Where the shadow falls before and after, as parts of a turn from straight up. */
const SHADOW = { from: 0.36, by: 0.085 }

export const sundial: CloseUp = {
  paint: (brush, x, y, { toy, at }) => {
    // It shakes its head, if a sundial can.
    const lean = Math.round(Math.sin(at.jump * Math.PI * 3) * 3 * Math.min(1, at.jump * 2))
    // The post it stands on, with moss up one side, and what is carved round it on the front.
    outlined(brush, STONE.main, x - 24, y + 16, 48, 28)
    box(brush, STONE.light, x - 23, y + 17, 5, 26)
    box(brush, STONE.dark, x + 14, y + 17, 9, 26)
    for (const [across, down, wide] of [[-23, 38, 9], [-23, 34, 5], [-20, 41, 14], [9, 40, 14], [17, 36, 6]] as const)
      box(brush, '#7FA66A', x + across, y + down, wide, 3)
    const left = x - 52 + lean
    oval(brush, PLUM, left - 1, y - 23, 106, 46)
    oval(brush, STONE.dark, left, y - 17, 104, 38)
    outlined(brush, STONE.main, left + 8, y + 9, 88, 12)
    writeMiddle(brush, CARVED[game.OPINIONS[toy.luck[0]!]!]!, left + 8, y + 13, 88, '#4A4270')
    oval(brush, PLUM, left - 1, y - 27, 106, 40)
    oval(brush, STONE.light, left, y - 26, 104, 38)
    oval(brush, STONE.main, left + 5, y - 24, 94, 34)
    oval(brush, '#D6CFBE', left + 9, y - 22, 86, 30)
    const [across, down] = [left + 52, y - 7]
    for (let mark = 0; mark < 12; mark++) {
      const spot = round(0, 0, mark / 12, 1000)
      box(brush, mark % 3 === 0 ? PLUM : STONE.darkest, across - 1 + Math.round(spot.x * 0.043), down - 1 + Math.round(spot.y * 0.0145), mark % 3 === 0 ? 3 : 2, 2)
    }
    // The shadow, and then what makes it.
    const turn = SHADOW.from + SHADOW.by * at.one
    const tip = round(0, 0, turn, 1000)
    for (let wide = 0; wide < 3; wide++)
      line(brush, '#5A5280', across + wide, down, across + wide + Math.round(tip.x * 0.037), down + Math.round(tip.y * 0.0125), 1)
    for (const [colour, inset] of [[PLUM, 0], ['#C98A4E', 1]] as const) {
      for (let row = inset * 2; row < 22 - inset; row++)
        box(brush, colour, across - 4 + inset - Math.round(row * 0.1), down - 22 + row, 5 - inset * 2 + Math.round(row * 0.6), 1)
    }
    box(brush, '#EBCB7A', across - 3, down - 19, 1, 14)
  },
}

const FLAP = { width: 28, height: 20, apart: 32, y: 23 }
/** From the middle, for however many there are left. */
const flapSpot = (count: number, index: number) => Math.round((index - count / 2) * FLAP.apart) + 2
/** Which of the four is up, once somebody has tried it. */
const triedIn = (says: string) => says === 'on' ? 'now' : says.startsWith('not-') ? says.slice(4) : null
const flapWords = (flap: string, minute: number): string => ({ now: digits(minute), was: digits(minute - 60) })[flap]?.split(':')[0] ?? flap.toUpperCase()

export const departures: CloseUp = {
  paint: (brush, x, y, { toy, minute, at }) => {
    outlined(brush, '#2E3A5E', x - 62, y - 44, 124, 60)
    box(brush, '#4F6FA8', x - 60, y - 43, 120, 1)
    writeMiddle(brush, 'THE TIME IS', x - 62, y - 38, 124, '#A9B9F8')
    const up = triedIn(toy.says)
    // The hole is where the hour goes. Going round, a flap is only half of itself.
    const colon = `:${digits(minute).split(':')[1]}`
    outlined(brush, '#1E1A2E', x - 48, y - 28, 58, 34)
    if (up) {
      const words = flapWords(up, minute)
      const times = words.length > 3 ? 3 : words.length > 2 ? 4 : 5
      const tall = Math.round(30 * (1 - Math.abs(Math.sin(at.jump * Math.PI * 2)) * 0.8))
      box(brush, '#33456E', x - 46, y - 11 - Math.floor(tall / 2), 54, tall)
      if (tall > 26)
        writeBigMiddle(brush, words, x - 19, y - 11 - Math.floor(times * 2.5), up === 'now' ? '#FFF3DC' : YELLOW, times)
      box(brush, '#1E1A2E', x - 46, y - 11, 54, 1)
    }
    else {
      writeBigMiddle(brush, '?', x - 19, y - 21, '#5A5280', 4)
    }
    writeBig(brush, colon, x + 14, y - 23, '#FFF3DC', 5)
    // What there is on the bench. One that has been tried goes back in the box.
    outlined(brush, '#8A5A3C', x - 64, y + FLAP.y + 14, 128, 9)
    toy.moves.forEach((flap, index) => {
      const spot = flapSpot(toy.moves.length, index)
      outlined(brush, '#33456E', x + spot, y + FLAP.y - 2, FLAP.width, FLAP.height)
      box(brush, '#4F6FA8', x + spot + 1, y + FLAP.y - 1, FLAP.width - 2, 1)
      const words = flapWords(flap, minute)
      const times = words.length > 2 ? 1 : 2
      writeBig(brush, words, x + spot + Math.floor((FLAP.width - bigWide(words, times)) / 2), y + FLAP.y + (times > 1 ? 3 : 5), '#FFF3DC', times)
    })
  },
  spots: ({ moves }) => moves.map((move, index): Spot => ({ move, x: flapSpot(moves.length, index) - 2, y: FLAP.y - 8, width: FLAP.apart, height: 32 })),
}

const SEA = { deep: '#2E6E94', main: '#3FA3C4', light: '#BFE6F7' }

export const tideClock: CloseUp = {
  paint: (brush, x, y, { toy, at, isYours }) => {
    const [cx, cy] = [x, y - 10]
    roundThing(brush, '#33456E', cx - 34, cy - 34, 68, 68)
    oval(brush, CREAM, cx - 30, cy - 30, 60, 60)
    // The bottom half of it is the sea.
    for (let row = 4; row < 30; row++) {
      const half = Math.round(Math.sqrt(30 ** 2 - row ** 2)) - 1
      box(brush, row < 7 ? SEA.light : SEA.main, cx - half, cy + row, half * 2, 1)
    }
    writeMiddle(brush, 'HIGH', cx - 30, cy - 26, 60, PLUM)
    writeMiddle(brush, 'LOW', cx - 30, cy + 21, 60, CREAM)
    const tip = round(cx, cy, 0.62 + at.one * 0.055, 22)
    line(brush, PLUM, cx, cy, tip.x, tip.y, 3)
    line(brush, CORAL, cx, cy, tip.x, tip.y, 2)
    roundThing(brush, YELLOW, cx - 3, cy - 3, 8, 8)
    if (toy.isOn || toy.moves.includes('pin'))
      paintKey(brush, cx - (toy.isOn ? 24 : 42), cy - 6, isYours)
  },
}

/** All along the foot of the wall, and a good way up it when there is one coming. `rise` is how far up, in pixels. */
export function paintWaves(brush: Brush, width: number, base: number, rise: number) {
  for (let across = 0; across < width; across++) {
    const tall = Math.round(9 + Math.sin(across / width * Math.PI) ** 2 * rise + Math.sin(across / 5) * 1.6)
    box(brush, SEA.deep, across, base - tall, 1, tall)
    box(brush, SEA.main, across, base - tall, 1, Math.max(3, Math.floor(tall * 0.6)))
    box(brush, '#FFFFFF', across, base - tall, 1, rise > 6 && across % 5 !== 0 ? 3 : 1)
  }
}
