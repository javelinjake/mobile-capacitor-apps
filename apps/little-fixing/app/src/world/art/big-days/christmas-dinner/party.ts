import type { christmasGame, Save, Who } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import type { Spot } from './cracker'
import type { HatSort } from './hats'
import { dressOf } from '../../../dress'
import { paintCupsUp } from '../../insides/cafe'
import { paintPartyFlags } from '../../kit/big-days'
import { addLight, paintGlow } from '../../kit/glow'
import { wordsWide, write } from '../../kit/letters'
import { wearing } from '../../kit/months'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, YELLOW } from '../../paint'
import { paintPerson, paintPlayer, PEOPLE, PLAYER_COLOURS } from '../../people'
import { drawBang, drawCracker, drawWaiting } from './cracker'
import { browOf, drawHat, HAT } from './hats'
import { drawNovelty } from './novelties'
import { DISHES, drawCloth, drawPlate, drawPudding } from './table'

/** Christmas dinner from your chair: the café behind, everybody in two rows with a hat on, the table, and the top of your own head. */

export interface PartyPlan {
  width: number
  height: number
  /** Where everybody’s feet would be, if there were no table. The ones who pull a cracker with you are in the middle of the front. */
  seats: { who: Who, x: number, feet: number }[]
  /** The far edge of the table, and the near one. */
  back: number
  front: number
  /** The middle of you. */
  you: number
}

const PERSON = { width: 14, height: 26 }
/** How much of somebody behind a table there is to see, and how much further back the second row is. */
const [SEEN, BEHIND] = [17, 17]

/** Everybody who has come, in two rows. It is worked out once for each size of picture. */
export function planParty(width: number, height: number, pullers: readonly Who[], everybody: readonly Who[]): PartyPlan {
  const front = height - 13
  const back = front - Math.round(Math.max(48, Math.min(70, height * 0.32)))
  const rest = everybody.filter(who => !pullers.includes(who))
  const near = Math.min(rest.length, Math.max(0, Math.ceil(everybody.length / 2) - pullers.length))
  const [ends, behind] = [rest.slice(0, near), rest.slice(near)]
  const half = Math.ceil(ends.length / 2)
  const rows = [{ who: behind, aside: 1, feet: back + PERSON.height - SEEN - BEHIND }, { who: [...ends.slice(0, half), ...pullers, ...ends.slice(half)], aside: -1, feet: back + PERSON.height - SEEN }]
  // Each row a quarter of a chair along, one each way, so that nobody is behind anybody’s hat.
  const seats = rows.flatMap(({ who: row, aside, feet }) => {
    const apart = Math.min(22, (width - 6) / Math.max(1, row.length))
    const from = (width - apart * row.length) / 2
    return row.map((who, index) => ({ who, x: Math.round(from + apart * (index + 0.5 + aside / 4)), feet }))
  })
  return { width, height, seats, back, front, you: Math.round(width / 2) }
}

export interface PartyShown {
  /** The one being pulled, or the last that was, and how many there were to begin with. */
  at: number
  of: number
  who: Who
  /** Not picked up yet, being pulled, or in two. */
  cracker: 'waiting' | 'held' | 'gone'
  isYours: boolean
  /** How hard it is being pulled, in pixels each way. */
  pull: number
  /** From 0, as it goes off, to 1. */
  bang: number
  /** How far off everybody’s heads the hats are. */
  hop: number
  /** How far down everybody has sunk. */
  sunk: number
  /** What the whole table is saying. */
  cry: string
  won: readonly christmasGame.NoveltyId[]
  hats: HatSort
  /** Lights out, and something small and blue is coming round the counter: from 0, when there is only the light of it, to 1, in front of you. Null before that. */
  pudding: number | null
}

function paintRoom({ width, height, back }: PartyPlan): HTMLCanvasElement {
  return picture(width, height, (brush) => {
    box(brush, '#F3E3C4', 0, 0, width, height)
    // Tiles, as they are on the café’s own wall, and the panels under them.
    for (let y = 6; y < back; y += 9) {
      box(brush, '#E4CFA8', 0, y, width, 1)
      for (let x = (y / 9 | 0) % 2 * 7; x < width; x += 14)
        box(brush, '#E4CFA8', x, y - 8, 1, 8)
    }
    box(brush, '#1E7470', 0, back - 18, width, 40)
    box(brush, '#48BDAA', 0, back - 18, width, 2)
    // Whatever there is above everybody’s hats: a window, the board, and if there is room, the cups.
    const free = back - SEEN - BEHIND - 22
    const hasCups = free > 74
    const tall = Math.max(20, Math.min(76, hasCups ? free - 36 : free))
    window(brush, 6, 14, Math.min(92, Math.round(width * (hasCups ? 0.48 : 0.4))), tall)
    board(brush, width - 42, 16, tall)
    if (hasCups)
      brush.drawImage(paintCupsUp(), Math.round((width - 94) / 2), 14 + tall + 12)
    for (const [index, sag] of [7, 9].entries())
      brush.drawImage(paintPartyFlags(Math.ceil(width / 2) + 8, sag), index === 0 ? -6 : Math.floor(width / 2) - 2, 0)
  })
}

/** The high street, with snow on the sill whatever the weather, because Olwen sprayed it on. */
function window(brush: Brush, x: number, y: number, wide: number, tall: number) {
  outlined(brush, '#A2683A', x - 2, y - 2, wide + 4, tall + 6)
  box(brush, '#A9CFE2', x, y, wide, tall)
  box(brush, '#D7E8EC', x, y + Math.floor(tall * 0.55), wide, Math.ceil(tall * 0.45))
  // Roofs over the road, and a chimney somebody’s got a fire under.
  for (const [across, up, colour] of [[0.05, 0.5, '#8E7B9C'], [0.38, 0.38, '#7C6C8E'], [0.7, 0.55, '#8E7B9C']] as const) {
    const [left, roof] = [x + Math.floor(wide * across), y + Math.floor(tall * up)]
    for (let row = 0; row < tall * (1 - up); row++) {
      const half = Math.min(Math.floor(wide * 0.13), row)
      box(brush, row < 2 ? '#FFFFFF' : colour, Math.max(x, left + Math.floor(wide * 0.13) - half), roof + row, Math.min(half * 2 + 1, x + wide - left - Math.floor(wide * 0.13) + half), 1)
    }
  }
  box(brush, '#A2683A', x + Math.floor(wide / 2), y, 2, tall)
  box(brush, '#A2683A', x, y + Math.floor(tall / 3), wide, 2)
  for (let across = 0; across < wide; across += 3) {
    const up = 2 + Math.floor(scatter(across, 9) * 4)
    box(brush, '#FFFFFF', x + across, y + tall - up, 3, up)
  }
}

/** The soup board, with four hundred fairy lights round it. */
function board(brush: Brush, x: number, y: number, tall: number) {
  const [wide, high] = [32, Math.min(tall, 40)]
  outlined(brush, '#A2683A', x, y, wide, high)
  box(brush, '#3B4A48', x + 2, y + 2, wide - 4, high - 4)
  write(brush, 'Yes', x + Math.floor((wide - wordsWide('Yes')) / 2), y + Math.floor(high / 2) - 6, '#FFE08A')
  write(brush, 'Soup', x + Math.floor((wide - wordsWide('Soup')) / 2), y + Math.floor(high / 2) + 1, '#FFF3DC')
  const lights = [CORAL, YELLOW, '#8FD6CC', '#FFFFFF', '#C9B6F0']
  for (let dot = 0; dot < wide + 2; dot += 3) {
    box(brush, lights[dot % 5]!, x - 1 + dot, y - 1 + dot % 2, 2, 2)
    box(brush, lights[(dot + 2) % 5]!, x - 1 + dot, y + high - 1 - dot % 2, 2, 2)
  }
  for (let dot = 3; dot < high - 2; dot += 3) {
    box(brush, lights[(dot + 1) % 5]!, x - 1 + dot % 2, y + dot, 2, 2)
    box(brush, lights[(dot + 3) % 5]!, x + wide - 1 - dot % 2, y + dot, 2, 2)
  }
}

/** What somebody has on, down to the hand, for the arm that goes out to a cracker. */
const armOf = ({ Y: sleeve, S: hand }: Record<string, string>) => ({ sleeve: sleeve!, hand: hand! })

/** Paints all of it, and keeps the parts that never change. */
export function createParty(plan: PartyPlan, save: Pick<Save, 'seed' | 'day'>) {
  const { width, height, seats, back, front, you } = plan
  const room = wearing(dressOf('cafe', save), () => paintRoom(plan))
  const cloth = picture(width, height, (brush) => {
    drawCloth(brush, width, back, front)
    const middle = Math.round(back + (front - back) * 0.36)
    for (const [index, dish] of DISHES.entries()) {
      // Either side of the middle, which is kept clear, and only as many as there is room for.
      const out = 38 + Math.floor(index / 2) * 27
      const x = you + (index % 2 === 0 ? -out : out)
      if (x > 10 && x < width - 10)
        dish(brush, x, middle + (index % 3) - 1)
    }
    drawPlate(brush, you, front - 5)
  })
  const [glow, faces] = [paintGlow(64, 46, '#6FA0FF', 0.75), paintGlow(Math.ceil(width * 0.62), 44, '#5F86E8', 0.5)]

  function person(brush: Brush, { who, x, feet }: PartyPlan['seats'][number], index: number, { hop, sunk, hats }: PartyShown) {
    const down = Math.round(sunk * (0.7 + index % 3 * 0.25))
    const y = feet - PERSON.height + down
    brush.drawImage(paintPerson(who).down.stand, x - PERSON.width / 2, y)
    const up = Math.round(hop * (0.6 + (index * 7 % 5) * 0.2))
    drawHat(brush, hats, index, x - HAT.width / 2, y + browOf(who) - HAT.height + 1 - up)
  }

  /** Where the two ends of it are, between the two of you: it is as long as it is, wherever they are sitting. */
  function ends(shown: PartyShown): [near: Spot, far: Spot] {
    const them = seats.find(({ who }) => who === shown.who)?.x ?? you
    const [from, to] = [{ x: you, y: front - 7 }, { x: them, y: back + 3 }]
    const [middle, long] = [{ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }, Math.hypot(to.x - from.x, to.y - from.y)]
    const half = Math.max(16, Math.min(22, long / 2 - 4)) + shown.pull
    const [x, y] = [(to.x - from.x) / long * half, (to.y - from.y) / long * half]
    return [{ x: middle.x - x, y: middle.y - y }, { x: middle.x + x, y: middle.y + y }]
  }

  function arm(brush: Brush, fromX: number, fromY: number, { x, y }: Spot, { sleeve, hand }: ReturnType<typeof armOf>) {
    const steps = Math.max(1, Math.ceil(Math.hypot(x - fromX, y - fromY)))
    for (const [thick, tone] of [[6, PLUM], [4, sleeve]] as const) {
      for (let step = 0; step <= steps; step++)
        box(brush, tone, Math.round(fromX + (x - fromX) * step / steps - thick / 2), Math.round(fromY + (y - fromY) * step / steps - thick / 2), thick, thick)
    }
    outlined(brush, hand, Math.round(x) - 3, Math.round(y) - 3, 6, 6)
  }

  return (brush: Brush, shown: PartyShown, seconds: number, isCalm: boolean) => {
    const { at, of, cracker, isYours, bang, won, cry, pudding } = shown
    brush.drawImage(room, 0, 0)
    seats.forEach((seat, index) => person(brush, seat, index, shown))
    brush.drawImage(cloth, 0, 0)
    // The ones still to go are by your left hand, and what you have won is by your right.
    for (let index = at + 1; index < of; index++)
      drawWaiting(brush, you - 43 - Math.floor((index - at - 1) / 2) * 26, front - 9 - (index - at - 1) % 2 * 9, index)
    won.forEach((id, index) => drawNovelty(brush, id, you + 20 + index % 3 * 12, front - 11 - Math.floor(index / 3) * 11))

    if (pudding !== null) {
      brush.fillStyle = 'rgba(14, 10, 48, 0.66)'
      brush.fillRect(0, 0, width, height)
      const base = back + Math.round((front - back) * 0.42)
      const x = Math.round(you + (width / 2 + 4) * (1 - pudding))
      addLight(brush, faces, x, back - 8)
      addLight(brush, glow, x, base - 14)
      drawPudding(brush, x, base, isCalm ? 0 : Math.floor(seconds * 5))
    }
    else if (cracker !== 'waiting') {
      const them = seats.find(({ who }) => who === shown.who)?.x ?? you
      const [near, far] = ends(shown)
      const apart = cracker === 'gone' ? 16 : 0
      arm(brush, them, back + 1, far, armOf(PEOPLE[shown.who].colours))
      arm(brush, you, front + 6, near, armOf(PLAYER_COLOURS))
      drawCracker(brush, near, far, { paper: at, apart, big: isYours ? 'near' : 'far', isStretched: shown.pull > 1 })
      if (cracker === 'gone')
        drawBang(brush, { x: (near.x + far.x) / 2, y: (near.y + far.y) / 2 }, isCalm ? 0 : bang, 46)
    }
    const player = paintPlayer().up.stand
    brush.drawImage(player, you - PERSON.width / 2, height - 19)
    drawHat(brush, shown.hats, 2, you - HAT.width / 2, height - 19 + 5 - HAT.height + 1 - Math.round(shown.hop * 0.5))
    if (cry)
      say(brush, cry, you, Math.max(6, back - SEEN - BEHIND - 30), width)
  }
}

/** What the whole table says, in letters twice as big as a sign’s. */
function say(brush: Brush, words: string, middle: number, y: number, width: number) {
  const wide = wordsWide(words) * 2
  const x = Math.max(2, Math.min(width - wide - 2, middle - Math.floor(wide / 2)))
  outlined(brush, CREAM, x - 6, y - 5, wide + 12, 20)
  box(brush, PLUM, middle - 3, y + 14, 6, 3)
  box(brush, CREAM, middle - 2, y + 13, 4, 3)
  brush.save()
  brush.translate(x, y)
  brush.scale(2, 2)
  write(brush, words, 0, 0, PLUM)
  brush.restore()
}
