import type { mendingGame, Save, Who } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { dressOf } from '../../../dress'
import { cake, paintPartyFlags, partyNow, urn } from '../../kit/big-days'
import { wearing } from '../../kit/months'
import { oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, TEAL, YELLOW } from '../../paint'
import { paintPerson } from '../../people'

/** The table on Mending Morning, as you stand at it: the queue on the far side, and whatever is out of its bag in the middle. */

export interface TablePlan {
  width: number
  height: number
  /** The far edge of the cloth, and where it folds over the near one. */
  far: number
  near: number
  /** Where the thing goes. Everything else on the table is measured from there. */
  middle: { x: number, y: number }
}

/** The near end of the cloth, with a row of tickets pinned along it. */
const HEM = 13

export function planTable(width: number, height: number): TablePlan {
  const far = Math.max(26, Math.min(50, Math.round(height * 0.3)))
  const near = height - HEM
  return { width, height, far, near, middle: { x: Math.round(width / 2), y: Math.round((far + near) / 2) + 2 } }
}

/** How they left the table: with a new part in, or with tape on. */
export type Ticket = 'right' | 'taped' | null

export interface TableShown {
  queue: readonly mendingGame.BrokenThing[]
  /** Whose turn it is. It goes from one to the next as they shuffle along. */
  turn: number
  tickets: readonly Ticket[]
  /** The bag is shut, and still on the table. */
  isShut: boolean
  /** What is out on the table, both ways up, and how far over it is: 0 is its front and 1 is its back. */
  front: HTMLCanvasElement
  back: HTMLCanvasElement
  over: number
  /** How far off the table it still is, in pixels. */
  up: number
  /** The middle of the glass, from the middle of the thing. */
  glass: { x: number, y: number }
  /** Yours has the handle that you printed on it. The other sort is for the opera. */
  isYours: boolean
  /** How high the one whose thing it is is jumping. */
  hop: number
  isMended: boolean
}

const LIT = 'rgba(255, 255, 255, 0.45)'
const SHADED = 'rgba(32, 18, 58, 0.2)'
/** How far apart they stand. */
const APART = 19
const BAGS = ['#C98A4E', '#4F8FCB', '#B8583C', '#7FA66A', '#8B83B0', '#D8A24A', '#6F7FA8', '#C4628C']

/** What keeps still: the front of the café, the flags, and the cloth. */
function paintBehind({ width, height, far, near }: TablePlan, save: Save): HTMLCanvasElement {
  return wearing(dressOf('street', save), () => picture(width, height, (brush) => {
    const [main, other] = partyNow()
    box(brush, '#E9D3B0', 0, 0, width, far)
    for (let row = 0; row * 5 < far; row++) {
      box(brush, '#D9BE96', 0, row * 5 + 4, width, 1)
      for (let x = (row % 2) * 7; x < width; x += 14)
        box(brush, '#D9BE96', x, row * 5, 1, 5)
    }
    // The café’s window goes along behind them, with somebody’s tea steaming in it.
    outlined(brush, '#5B3726', 6, -4, width - 12, far - 1)
    box(brush, '#F7DFA6', 9, 0, width - 18, far - 8)
    for (let x = 9; x < width - 12; x += 34)
      box(brush, '#5B3726', x + 31, 0, 3, far - 7)
    box(brush, LIT, 9, 0, width - 18, 2)
    if (far > 34)
      brush.drawImage(paintPartyFlags(width + 12, 5), -6, -1)

    box(brush, PLUM, 0, far - 1, width, 1)
    box(brush, CREAM, 0, far, width, height - far)
    for (let row = 0; far + row * 9 < near; row++) {
      for (let x = (row % 2) * 9 - 2; x < width; x += 18)
        box(brush, main, x, far + row * 9, 9, Math.min(9, near - far - row * 9))
    }
    brush.globalAlpha = 0.62
    box(brush, CREAM, 0, far, width, near - far)
    brush.globalAlpha = 1
    box(brush, '#FFFFFF', 0, far, width, 1)
    box(brush, PLUM, 0, near, width, 1)
    box(brush, main, 0, near + 1, width, HEM - 1)
    box(brush, other, 0, height - 2, width, 1)
    for (let x = 7; x < width; x += 13)
      box(brush, SHADED, x, near + 1, 2, HEM)

    // Where there is room at the ends there is tea, a cake, and the tin of odd screws.
    if (width > 190) {
      urn(brush, 10, far + 16)
      cake(brush, 28, far + 14)
      outlined(brush, TEAL, width - 30, far + 6, 20, 13)
      box(brush, PLUM, width - 28, far + 8, 16, 4)
      for (const [x, y] of [[-26, 8], [-21, 9], [-17, 8]] as const)
        box(brush, '#C9CED8', width + x, far + y, 3, 2)
    }
  }))
}

/** Full and shut, or empty and fallen in on itself. `y` is what it stands on. */
function paintBag(brush: Brush, colour: string, x: number, y: number, isShut: boolean) {
  const tall = isShut ? 26 : 9
  outlined(brush, colour, x - 13, y - tall, 26, tall)
  box(brush, SHADED, x + 5, y - tall + 1, 7, tall - 2)
  if (isShut) {
    box(brush, LIT, x - 12, y - tall + 1, 24, 2)
    for (const handle of [-6, 4])
      box(brush, PLUM, x + handle, y - tall - 6, 2, 6)
    box(brush, PLUM, x - 5, y - tall - 7, 10, 2)
    return
  }
  // The mouth of it, wide open, and a handle flopped over either end.
  roundThing(brush, colour, x - 13, y - tall - 4, 26, 8)
  roundThing(brush, '#3A2E55', x - 10, y - tall - 2, 20, 4)
  for (const [across, down, wide, high] of [[-17, -8, 5, 1], [-17, -7, 1, 5], [-16, -2, 2, 1], [12, -8, 5, 1], [16, -7, 1, 5], [14, -2, 2, 1]] as const)
    box(brush, PLUM, x + across, y + down, wide, high)
}

/** Turned round its own upright middle, the way you would flip a pancake if you were careful. */
function paintTurned(brush: Brush, { front, back, over, up }: TableShown, { x, y }: TablePlan['middle']) {
  const lean = Math.cos(Math.PI * Math.max(0, Math.min(1, over)))
  const shown = lean >= 0 ? front : back
  const wide = Math.max(2, Math.round(shown.width * Math.abs(lean)))
  const lift = Math.round(up + (1 - Math.abs(lean)) * 6)
  oval(brush, SHADED, x - Math.round(wide * 0.36), y + Math.round(shown.height / 2) - 11, Math.round(wide * 0.72), 6)
  brush.drawImage(shown, x - Math.floor(wide / 2), y - Math.floor(shown.height / 2) - lift, wide, shown.height)
}

/** What is under the glass, before any of it is drawn over. */
let under: HTMLCanvasElement | null = null

/** Two pixels of glass for every one under it, a row at a time. */
function magnify(brush: Brush, x: number, y: number, across: number) {
  under ??= document.createElement('canvas')
  under.width = across
  under.height = across
  under.getContext('2d')!.drawImage(brush.canvas, x - across / 2, y - across / 2, across, across, 0, 0, across, across)
  for (let row = 0; row < across; row++) {
    const half = Math.floor(Math.sqrt(across ** 2 - (row * 2 + 1 - across) ** 2) / 2)
    if (half > 0)
      brush.drawImage(under, across / 2 - half, row, half * 2, 1, x - half * 2, y - across + row * 2, half * 4, 2)
  }
}

/** The ring round it: dark outside, two pixels of colour, and a glint. */
function rim(brush: Brush, colour: string, x: number, y: number, across: number) {
  for (let down = -across - 3; down <= across + 3; down++) {
    for (let right = -across - 3; right <= across + 3; right++) {
      const from = Math.hypot(right + 0.5, down + 0.5) - across
      if (from >= 0 && from < 3)
        box(brush, from < 2 ? colour : PLUM, x + right, y + down, 1, 1)
    }
  }
  for (const [right, down] of [[-6, -8], [-7, -7], [-8, -6]] as const)
    box(brush, '#FFFFFF', x + Math.round(right * across / 12), y + Math.round(down * across / 12), 2, 1)
}

export const LENS = 14
/** The glasses for the opera have two of them, and you look through the left one. */
const SMALL = 10
const BETWEEN = 24

function paintGlass(brush: Brush, x: number, y: number, isYours: boolean) {
  if (isYours) {
    magnify(brush, x, y, LENS)
    for (const [colour, inset] of [[PLUM, 0], [CORAL, 1]] as const) {
      for (let along = inset; along < 15 - inset; along++)
        box(brush, along < 3 && inset ? '#C9CED8' : colour, x + 10 + along + inset, y + 10 + along + inset, 6 - inset * 2, 6 - inset * 2)
    }
    rim(brush, '#C9CED8', x, y, LENS)
    return
  }
  magnify(brush, x, y, SMALL)
  magnify(brush, x + BETWEEN, y, SMALL)
  outlined(brush, YELLOW, x + BETWEEN / 2 - 3, y - 3, 6, 5)
  outlined(brush, YELLOW, x + BETWEEN + 8, y + 7, 4, 16)
  rim(brush, YELLOW, x, y, SMALL)
  rim(brush, YELLOW, x + BETWEEN, y, SMALL)
}

/** A ticket for each of the eight: a tick, or a roll of tape. */
function paintTickets(brush: Brush, { width, near }: TablePlan, tickets: readonly Ticket[], now: number) {
  const left = Math.round((width - tickets.length * 13) / 2)
  tickets.forEach((ticket, index) => {
    const x = left + index * 13
    outlined(brush, index === now ? YELLOW : CREAM, x, near + 2, 12, 10)
    if (ticket === 'right') {
      for (const [across, down] of [[2, 4], [3, 5], [4, 6], [5, 5], [6, 4], [7, 3], [8, 2]] as const)
        box(brush, '#2F8A57', x + across, near + 2 + down, 2, 2)
    }
    if (ticket === 'taped') {
      roundThing(brush, '#E6D3A0', x + 2, near + 3, 8, 8)
      box(brush, PLUM, x + 5, near + 6, 2, 2)
    }
  })
}

const SPARKS = [[-26, -12], [24, -16], [28, 8], [-22, 13], [2, -20]] as const

export function createTablePainter(plan: TablePlan, save: Save) {
  const behind = paintBehind(plan, save)
  const people = new Map<Who, HTMLCanvasElement>()
  const standing = (who: Who) => {
    const figure = people.get(who) ?? paintPerson(who).down.stand
    people.set(who, figure)
    return figure
  }
  const { middle, far } = plan

  return (brush: Brush, shown: TableShown) => {
    const { queue, turn, tickets, isShut, isMended, glass, isYours, hop, up } = shown
    const now = Math.min(queue.length - 1, Math.round(turn))
    brush.drawImage(behind, 0, 0)
    // The far side of the table hides everything below the elbow. The ones who have been are on the left, and in no hurry.
    brush.save()
    brush.beginPath()
    brush.rect(0, 0, plan.width, far - 1)
    brush.clip()
    queue.forEach(({ who }, index) => {
      const x = middle.x - 7 + Math.round((index - turn) * APART)
      brush.drawImage(standing(who), x, far - 21 - (index === now ? Math.round(hop) : 0))
    })
    brush.restore()

    paintTickets(brush, plan, tickets, now)
    const colour = BAGS[now % BAGS.length]!
    if (isShut) {
      oval(brush, SHADED, middle.x - 14, middle.y + 11 + 2, 28, 5)
      paintBag(brush, colour, middle.x, middle.y + 15 - Math.round(up), true)
    }
    else {
      paintBag(brush, colour, Math.max(14, middle.x - 58), far + 14, false)
      paintTurned(brush, shown, middle)
      if (isMended) {
        for (const [x, y] of SPARKS) {
          box(brush, '#FFFFFF', middle.x + x - 1, middle.y + y, 3, 1)
          box(brush, '#FFFFFF', middle.x + x, middle.y + y - 1, 1, 3)
        }
      }
    }
    paintGlass(brush, middle.x + Math.round(glass.x), middle.y + Math.round(glass.y), isYours)
  }
}
