import type { bonfireGame } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import type { NightShown } from './night'
import { bonfireGame as game } from '@ld/little-fixing-core'
import { icon } from '../../icons'
import { wordsWide, write } from '../../kit/letters'
import { boards } from '../../kit/shapes'
import { box, CREAM, outlined, picture, PLUM, shade } from '../../paint'
import { paintPerson } from '../../people'
import { FIREWORK, paintFirework } from './firework'
import { paintSky, PERSON_TALL } from './night'

/** Setting them out: ten tubes in two trays of sand on the jetty, and five people behind them who have each asked for something. */

const ACROSS = game.HALF
/** From the top of one firework to the bottom of its number, and from the sand to there. */
const TUBE = 38
const TRAY = 14
/** How much of a firework is down in the sand. */
const BURIED = 4
const BUBBLE = { width: 27, height: 24 }
/** How much of somebody there has to be room for. */
const HEAD = 13
/** The × in the corner of the page, which nothing goes under. */
const CORNER = 25

export interface RackPlan {
  width: number
  height: number
  /** Down to the feet of the ones who are asking, and where the trays begin. */
  askers: { left: number, apart: number, top: number, feet: number }
  /** `tall` is less when there is hardly any room, and they stand a little closer together. */
  tubes: { left: number, apart: number, top: number, tall: number }
}

export function planRack(width: number, height: number): RackPlan {
  const tall = height < 135 ? TUBE - 3 : TUBE
  const trays = tall * 2
  const needs = BUBBLE.height + 3 + HEAD
  const spare = Math.max(0, height - trays - needs)
  // On a short wide one they make room for the ×. Otherwise it has the sky to itself.
  const isUnder = spare < CORNER + 4
  const across = isUnder ? width - CORNER : width
  const apart = Math.min(44, Math.floor(across / ACROSS))
  const top = isUnder ? Math.min(2, spare) : CORNER + Math.round((spare - CORNER) * 0.35)
  const wide = Math.min(48, Math.floor(width / ACROSS))
  return {
    width,
    height,
    askers: { left: Math.floor((across - apart * ACROSS) / 2), apart, top, feet: top + BUBBLE.height + 3 + PERSON_TALL },
    tubes: { left: Math.floor((width - wide * ACROSS) / 2), apart: wide, top: height - trays - Math.min(10, Math.round(Math.max(0, spare - CORNER) * 0.3)), tall },
  }
}

/** The top left corner of a tube’s bit of tray. */
function tubeAt({ tubes: { left, apart, top, tall } }: RackPlan, tube: number) {
  const y = top + Math.floor(tube / ACROSS) * tall
  return { x: left + (tube % ACROSS) * apart, y, sand: y + tall - TRAY }
}

/** What a finger has come down on: a tube, somebody who has asked for something, or neither. */
export function whatIsAt(plan: RackPlan, { x, y }: { x: number, y: number }): { tube: number } | { asker: number } | null {
  const { askers, tubes } = plan
  const place = (left: number, apart: number) => Math.floor((x - left) / apart)
  if (y >= tubes.top) {
    const [across, down] = [place(tubes.left, tubes.apart), Math.floor((y - tubes.top) / tubes.tall)]
    return across >= 0 && across < ACROSS && down < 2 ? { tube: down * ACROSS + across } : null
  }
  const across = place(askers.left, askers.apart)
  return y >= askers.top && across >= 0 && across < ACROSS ? { asker: across } : null
}

/** What somebody has asked for, as short as it will go: a place, or a sign, and one or two fireworks. */
function asked(wish: bonfireGame.Wish): { sign: string, shows: readonly bonfireGame.Kind[] | 'same' } {
  switch (wish.wants) {
    case 'first': return { sign: '1', shows: [wish.kind] }
    case 'last': return { sign: '10', shows: [wish.kind] }
    case 'number-four': return { sign: '4', shows: [wish.kind] }
    case 'early': return { sign: '1-5', shows: [wish.kind] }
    case 'late': return { sign: '6-10', shows: [wish.kind] }
    case 'before': return { sign: '>', shows: [wish.kind, wish.then] }
    case 'together': return { sign: '+', shows: [wish.kind, wish.kind] }
    case 'after-whistler': return { sign: '>', shows: ['whistler', wish.kind] }
    case 'whistler-middle': return { sign: '5-6', shows: ['whistler'] }
    case 'never-two': return { sign: '×', shows: 'same' }
  }
}

/** One and the same thing twice, whatever it is: a star, and that star again. */
function twoTheSame(brush: Brush, x: number, y: number) {
  for (const along of [0, 12]) {
    for (const [colour, off] of [[PLUM, 1], ['#F2B53A', 0]] as const) {
      box(brush, colour, x + along + 4 - off, y - off, 1 + off * 2, 9 + off * 2)
      box(brush, colour, x + along - off, y + 4 - off, 9 + off * 2, 1 + off * 2)
      box(brush, colour, x + along + 2 - off, y + 2 - off, 5 + off * 2, 5 + off * 2)
    }
  }
}

function sign(brush: Brush, words: string, x: number, y: number) {
  if (words === '+') {
    box(brush, PLUM, x - 2, y + 2, 5, 1)
    box(brush, PLUM, x, y, 1, 5)
  }
  else if (words === '×') {
    for (let step = -2; step <= 2; step++) {
      box(brush, '#C8402F', x + step, y + 2 + step, 2, 1)
      box(brush, '#C8402F', x + step, y + 2 - step, 2, 1)
    }
  }
  else {
    write(brush, words, x - Math.floor(wordsWide(words) / 2), y, PLUM)
  }
}

/** Got it, or can’t have it as things are. A tick and a bar, so it is the shape that says so. */
function verdict(brush: Brush, granted: bonfireGame.Granted, x: number, y: number) {
  if (granted === null)
    return
  outlined(brush, granted ? '#2F8F5B' : '#8E88A4', x, y, 10, 9)
  if (!granted) {
    box(brush, CREAM, x + 3, y + 4, 4, 1)
    return
  }
  for (const [right, down] of [[2, 4], [3, 5], [4, 6], [5, 5], [6, 4], [7, 3]] as const)
    box(brush, CREAM, x + right, y + down - 1, 1, 2)
}

/** Five of them in a row, so that each fits over whoever it belongs to. */
function bubble(brush: Brush, wish: bonfireGame.Wish, granted: bonfireGame.Granted, middle: number, y: number, isPicked: boolean) {
  const x = middle - Math.floor(BUBBLE.width / 2)
  const face = granted ? '#DDF3DC' : '#FFF8EA'
  box(brush, isPicked ? '#FFC458' : PLUM, x + 1, y, BUBBLE.width - 2, BUBBLE.height)
  box(brush, isPicked ? '#FFC458' : PLUM, x, y + 1, BUBBLE.width, BUBBLE.height - 2)
  box(brush, face, x + 1, y + 1, BUBBLE.width - 2, BUBBLE.height - 2)
  for (let row = 0; row < 3; row++) {
    box(brush, isPicked ? '#FFC458' : PLUM, middle - 3 + row, y + BUBBLE.height - 1 + row, 6 - row * 2, 1)
    box(brush, face, middle - 2 + row, y + BUBBLE.height - 1 + row, Math.max(0, 4 - row * 2), 1)
  }
  const { sign: words, shows } = asked(wish)
  sign(brush, words, middle, y + 3)
  if (shows === 'same')
    twoTheSame(brush, middle - 10, y + 12)
  else if (shows.length === 1)
    brush.drawImage(icon(`firework-${shows[0]}`), middle - 7, y + 9)
  else
    shows.forEach((kind, index) => brush.drawImage(icon(`firework-${kind}`), middle - 13 + index * 12, y + 9))
  verdict(brush, granted, x + BUBBLE.width - 8, y + BUBBLE.height - 5)
}

/** A tray of sand on trestles, and the numbers on the front of it that Noor did with a stencil. */
function tray(brush: Brush, plan: RackPlan, row: number) {
  const { tubes: { left, apart }, width } = plan
  const { sand } = tubeAt(plan, row * ACROSS)
  const [x, wide] = [Math.max(-2, left - 3), Math.min(width + 4, apart * ACROSS + 6)]
  outlined(brush, '#B98A54', x, sand - 3, wide, 8)
  box(brush, '#D9B274', x + 1, sand - 2, wide - 2, 2)
  for (let speck = 0; speck < wide / 6; speck++)
    box(brush, speck % 2 === 0 ? '#F0D49A' : '#A87A46', x + 3 + speck * 6 + speck * 7 % 4, sand - 1 + speck % 3, 1, 1)
  outlined(brush, '#6A4A70', x, sand + 3, wide, 11)
  box(brush, '#8A668C', x + 1, sand + 4, wide - 2, 1)
  for (let tube = 0; tube < ACROSS; tube++) {
    const words = String(row * ACROSS + tube + 1)
    const middle = left + tube * apart + Math.floor(apart / 2)
    box(brush, CREAM, middle - 6, sand + 5, 12, 7)
    write(brush, words, middle - Math.floor(wordsWide(words) / 2), sand + 6, PLUM)
  }
}

/** Behind everything: the sea, with the light going, and the boards of the jetty. */
function paintBehind(plan: RackPlan, seen: NightShown): HTMLCanvasElement {
  const { width, height, askers, tubes } = plan
  const ground = Math.min(tubes.top + 4, askers.feet - 6)
  const horizon = Math.max(20, Math.min(ground - 8, askers.top + BUBBLE.height + 8))
  return picture(width, height, (brush) => {
    brush.drawImage(paintSky(width, horizon, seen), 0, 0)
    box(brush, '#101644', 0, horizon, width, ground - horizon)
    for (let wave = 0; wave < width / 7; wave++)
      box(brush, '#2A3272', wave * 37 % width, horizon + 1 + wave * 5 % Math.max(1, ground - horizon), 7, 1)
    boards(brush, 0, ground, width, height - ground, { tall: 9, about: 46, gap: '#2B1F3C', faces: ['#5E4760', '#66506A', '#574158'] }, 12)
    shade(brush, 0, ground, width, 3, 0.35)
    tray(brush, plan, 0)
    tray(brush, plan, 1)
  })
}

export interface RackShown {
  order: bonfireGame.Order
  wishes: readonly bonfireGame.Wish[]
  /** The tube that the next one goes in. */
  at: number
  /** Whoever is talking to you. */
  asker: number | null
  /** Where the last one was put in, and how far it still has to drop, in pixels. */
  dropped: number
  drop: number
}

const LIT = '#FFC458'

/** Four corners round it, so that it is a shape and not only a colour. */
function corners(brush: Brush, x: number, y: number, width: number, height: number) {
  for (const [colour, off] of [[PLUM, 1], [LIT, 0]] as const) {
    for (const [right, down] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
      box(brush, colour, x + off + right * (width - 7), y + off + down * (height - 2), 7, 2)
      box(brush, colour, x + off + right * (width - 2), y + off + down * (height - 7), 2, 7)
    }
  }
}

export function createRackPainter(plan: RackPlan, seen: NightShown) {
  const behind = paintBehind(plan, seen)
  const toys = Object.fromEntries(game.KINDS.map(kind => [kind, paintFirework(kind)]))
  const { askers, tubes } = plan
  return (brush: Brush, { order, wishes, at, asker, dropped, drop }: RackShown) => {
    brush.drawImage(behind, 0, 0)
    const middleOf = (index: number) => askers.left + index * askers.apart + Math.floor(askers.apart / 2)
    wishes.forEach(({ who }, index) => brush.drawImage(paintPerson(who).down.stand, middleOf(index) - 7, askers.feet - PERSON_TALL))
    // The trays are in front of their feet, and of a good deal more of them when there is not much room.
    if (askers.feet > tubes.top - 2) {
      const hides = askers.feet - tubes.top + 2
      brush.drawImage(behind, 0, tubes.top - 2, plan.width, hides, 0, tubes.top - 2, plan.width, hides)
    }
    order.forEach((kind, tube) => {
      const { x, sand } = tubeAt(plan, tube)
      const middle = x + Math.floor(tubes.apart / 2)
      if (kind === null) {
        // An empty tube, with nothing looking out of it.
        box(brush, PLUM, middle - 7, sand - 5, 14, 6)
        box(brush, '#C9A06A', middle - 6, sand - 4, 12, 4)
        box(brush, '#2A1838', middle - 5, sand - 4, 10, 2)
        return
      }
      const lifted = tube === dropped ? Math.round(drop) : 0
      brush.drawImage(toys[kind]!, 0, 0, FIREWORK.width, FIREWORK.height - BURIED, middle - 9, sand - FIREWORK.height + BURIED + 2 - lifted, FIREWORK.width, FIREWORK.height - BURIED)
    })
    const { x, y } = tubeAt(plan, at)
    const middle = x + Math.floor(tubes.apart / 2)
    corners(brush, middle - 13, y - 2, 26, tubes.tall)
    wishes.forEach((wish, index) => bubble(brush, wish, game.isGranted(wish, order), middleOf(index), askers.top, asker === index))
  }
}
