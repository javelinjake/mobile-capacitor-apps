import type { Save, Who } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import type { RowPlan } from './plan'
import type { Whose } from './tables'
import { longTableGame } from '@ld/little-fixing-core'
import { dressOf } from '../../../dress'
import { paintGull } from '../../harbour/chips'
import { paintPartyFlags, partyNow } from '../../kit/big-days'
import { write } from '../../kit/letters'
import { wearing } from '../../kit/months'
import { oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, YELLOW } from '../../paint'
import { paintPerson, paintVisitor } from '../../people'
import { clothAt } from './plan'
import { ring, tableFromTheSide } from './tables'

/** The row from the side, with the sea behind it and everybody waiting. */

export interface RowShown {
  /** How far each top is above level, in rings. They are on the move for a moment after a ring goes under one. */
  tops: readonly number[]
  rings: longTableGame.RingsUnder
  /** The one you are at. */
  at: number
  marble: number | null
  /** Along the row, on whoever’s head it is, and how far up off it he has hopped. */
  gull: { along: number, up: number }
  /** Along the row, and whether it has gone over. */
  jug: { along: number, isDown: boolean, isOver: boolean }
  /** How far over to one side the jelly is, in pixels. */
  jelly: number
  /** Everybody is on their feet, and this is how long they have been. */
  cheering: number | null
}

const SKY = ['#8CC6EA', '#A6D4EC', '#C4E0E6', '#E2E6D2', '#F6E2B8', '#FBD6A2'] as const
const JELLY = 2

/** Everything that keeps still: the evening, the sea, the flags and the quay. */
function paintBehind(plan: RowPlan, save: Save): HTMLCanvasElement {
  const { width, height, level, each, middleOf, groundAt } = plan
  const sea = level + 1
  return wearing(dressOf('harbour', save), () => picture(width, height, (brush) => {
    const horizon = sea - 13
    SKY.forEach((colour, band) => box(brush, colour, 0, Math.floor(horizon * band / SKY.length), width, Math.ceil(horizon / SKY.length) + 1))
    // The sun, late on, going down behind the point.
    const sun = Math.floor(width * 0.72)
    oval(brush, '#FFF0C0', sun - 9, horizon - 13, 18, 18)
    oval(brush, '#FFD98A', sun - 7, horizon - 11, 14, 14)
    // Between two heads, and at the far end from where the gravy mostly stops: a white gull is lost against it.
    if (horizon > 60)
      paintLighthouse(brush, middleOf(longTableGame.TABLES_IN_A_ROW - 1) - Math.floor(each / 2) - 4, horizon)
    box(brush, '#3B84A8', 0, horizon, width, height - horizon)
    box(brush, '#7FC0D4', 0, horizon, width, 1)
    for (let glint = 0; glint < 40; glint++) {
      const [x, y] = [Math.floor(scatter(glint, 3) * width), horizon + 2 + Math.floor(scatter(glint, 4) * 34)]
      box(brush, Math.abs(x - sun) < 16 ? '#FFE9B0' : '#5DA6C2', x, y, 3 + Math.floor(scatter(glint, 5) * 6), 1)
    }
    const flags = Math.max(2, plan.heads - 26)
    brush.drawImage(paintPartyFlags(width + 20, 9), -10, flags)
    paintQuay(brush, width, height, groundAt)
  }))
}

function paintLighthouse(brush: Brush, x: number, horizon: number) {
  oval(brush, '#5D8A78', x - 22, horizon - 5, 50, 12)
  outlined(brush, CREAM, x, horizon - 30, 8, 28)
  for (const stripe of [-24, -14])
    box(brush, CORAL, x + 1, horizon + stripe, 6, 5)
  outlined(brush, YELLOW, x + 1, horizon - 36, 6, 7)
  box(brush, PLUM, x + 1, horizon - 38, 6, 2)
}

/** It has always been the quay. */
function paintQuay(brush: Brush, width: number, height: number, groundAt: (x: number) => number) {
  for (let x = 0; x < width; x++) {
    const top = groundAt(x) - 4
    box(brush, PLUM, x, top, 1, 1)
    box(brush, '#CAC1CC', x, top + 1, 1, 3)
    box(brush, '#A299A8', x, top + 4, 1, height - top)
    for (let row = 0; top + 11 + row * 8 < height + 8; row++) {
      box(brush, '#857B90', x, top + 11 + row * 8, 1, 1)
      if ((x + (row % 2) * 9) % 18 === 0)
        box(brush, '#857B90', x, top + 4 + row * 8, 1, 8)
    }
  }
}

type Dish = (brush: Brush, x: number, base: number, lean: number) => void
/** What has been brought: potatoes, peas, a jelly, a loaf, a pie, honey, leaves and a cake. `base` is the cloth under it. */
const DISHES: readonly Dish[] = [
  (brush, x, base) => {
    roundThing(brush, '#4F8FCB', x - 6, base - 5, 13, 6)
    for (const [across, up] of [[-4, 7], [0, 8], [3, 7], [-2, 10], [1, 10]] as const)
      roundThing(brush, '#E9C98A', x + across - 1, base - up, 5, 4)
  },
  (brush, x, base) => {
    roundThing(brush, CREAM, x - 6, base - 5, 13, 6)
    for (let pea = 0; pea < 9; pea++)
      box(brush, pea % 3 === 0 ? '#A5DE8C' : '#48B06E', x - 4 + pea, base - 6 - (pea % 2) - (pea > 2 && pea < 7 ? 1 : 0), 2, 2)
  },
  (brush, x, base, lean) => {
    roundThing(brush, CREAM, x - 7, base - 3, 15, 4)
    for (let row = 0; row < 11; row++) {
      const [over, half] = [Math.round(lean * row / 11), row > 8 ? 2 : row > 4 ? 4 : 5]
      box(brush, PLUM, x - half + over, base - 3 - row, half * 2 + 1, 1)
      if (row < 10)
        box(brush, row > 4 ? '#F78E7C' : CORAL, x - half + 1 + over, base - 3 - row, half * 2 - 1, 1)
    }
    box(brush, '#FFD9D0', x - 2 + Math.round(lean * 0.6), base - 9, 1, 4)
  },
  (brush, x, base) => {
    roundThing(brush, '#C98A4E', x - 7, base - 8, 15, 9)
    for (const cut of [-3, 0, 3])
      box(brush, '#E9B479', x + cut, base - 7, 2, 2)
  },
  (brush, x, base) => {
    roundThing(brush, '#E9B479', x - 7, base - 9, 15, 7)
    box(brush, '#C98A4E', x - 1, base - 9, 3, 2)
    outlined(brush, '#9FD3E6', x - 7, base - 5, 15, 6)
  },
  (brush, x, base) => {
    outlined(brush, '#F0A92E', x - 5, base - 9, 10, 10)
    box(brush, '#FFE08A', x - 3, base - 7, 2, 6)
    outlined(brush, CREAM, x - 5, base - 12, 10, 4)
  },
  (brush, x, base) => {
    roundThing(brush, '#A2683A', x - 7, base - 6, 15, 7)
    for (const [across, up] of [[-5, 8], [-1, 9], [3, 8], [-3, 10], [1, 11]] as const)
      roundThing(brush, across % 2 ? '#48B06E' : '#7FD48E', x + across - 1, base - up, 6, 5)
  },
  (brush, x, base) => {
    roundThing(brush, CREAM, x - 7, base - 3, 15, 4)
    outlined(brush, '#FFF3DC', x - 5, base - 10, 11, 9)
    box(brush, '#F093B4', x - 4, base - 9, 9, 3)
    box(brush, CORAL, x - 1, base - 12, 3, 3)
  },
]

/** One of the row’s own, or somebody down for the day. */
const figure = (who: Who | null, index: number) => (who ? paintPerson(who) : paintVisitor(index)).down.stand

/** Down to the elbows, and the rest of them is as tall as it has to be: nobody has legs that stop behind a low table. */
const TO_THE_ELBOWS = 18
function paintBehindTheTable(brush: Brush, person: HTMLCanvasElement, x: number, y: number, top: number) {
  const { width } = person
  brush.drawImage(person, 0, 0, width, TO_THE_ELBOWS, x, y, width, TO_THE_ELBOWS)
  brush.drawImage(person, 0, TO_THE_ELBOWS - 1, width, 1, x, y + TO_THE_ELBOWS, width, Math.max(1, top - y - TO_THE_ELBOWS + 3))
}

function paintJug(brush: Brush, x: number, base: number, isDown: boolean) {
  if (isDown) {
    oval(brush, '#7A4A2B', x + 1, base - 2, 19, 4)
    oval(brush, '#A2683A', x + 4, base - 1, 9, 1)
    outlined(brush, '#F6F1E4', x - 8, base - 8, 12, 9)
    box(brush, '#4F8FCB', x - 5, base - 7, 2, 7)
    box(brush, '#7A4A2B', x + 2, base - 6, 2, 5)
    return
  }
  box(brush, PLUM, x - 8, base - 10, 4, 1)
  box(brush, PLUM, x - 9, base - 9, 2, 5)
  box(brush, PLUM, x - 8, base - 4, 4, 1)
  outlined(brush, '#F6F1E4', x - 5, base - 12, 11, 13)
  box(brush, '#FFFFFF', x - 3, base - 10, 2, 9)
  box(brush, '#4F8FCB', x - 4, base - 5, 9, 2)
  box(brush, '#7A4A2B', x - 4, base - 12, 9, 2)
  box(brush, PLUM, x + 6, base - 12, 2, 2)
}

export function createRowPainter(plan: RowPlan, save: Save, { tables, bet }: longTableGame.TableRow, guests: readonly (Who | null)[], whose: Whose) {
  const behind = paintBehind(plan, save)
  const { each, left, middleOf, groundAt, topAt, heads } = plan
  const isHighOnTheLeft = groundAt(0) <= groundAt(plan.width)
  const cloth = wearing(dressOf('harbour', save), () => partyNow()[0])

  return (brush: Brush, { tops, rings, at, marble, gull, jug, jelly, cheering }: RowShown) => {
    brush.drawImage(behind, 0, 0)
    guests.forEach((who, index) => {
      // Up on their toes as it goes by, one after another, and then all of them at once.
      const goesBy = jug.along > 0 && !jug.isDown ? Math.max(0, 1 - Math.abs(jug.along - index)) * 4 : 0
      const hop = Math.round(cheering === null ? goesBy : Math.abs(Math.sin(cheering * 9 + index * 1.7)) * 4)
      paintBehindTheTable(brush, figure(who, index), middleOf(index) - 7, heads - hop, clothAt(plan, tops, index))
    })
    // The gull, on whoever is next for gravy, looking the way it will come. He turns his back on a level table.
    if (!jug.isDown && !jug.isOver)
      brush.drawImage(paintGull(gull.along > guests.length - 1 ? 'standing' : 'looking'), middleOf(0) + Math.round(gull.along * each) - 6, heads - 10 - Math.round(gull.up))
    // Kit’s flag, on the one it is all going to stop at.
    const pole = middleOf(bet) + Math.floor(each / 2) - 4
    const flagBase = clothAt(plan, tops, bet + 0.3)
    box(brush, PLUM, pole, flagBase - 20, 1, 20)
    box(brush, PLUM, pole + 1, flagBase - 20, 8, 7)
    box(brush, CORAL, pole + 1, flagBase - 19, 7, 5)
    box(brush, CREAM, pole + 3, flagBase - 17, 2, 1)

    tables.forEach((id, index) => {
      const ground = groundAt(middleOf(index))
      tableFromTheSide(brush, id, left + index * each + 1, topAt(tops[index]!) + 2, each - 2, ground, rings[index], whose)
    })
    paintCloth(brush, plan, tops, cloth)
    DISHES.forEach((dish, index) => dish(brush, middleOf(index), clothAt(plan, tops, index), index === JELLY ? jelly : 0))
    paintNumbers(brush, plan, at)
    paintPile(brush, plan, rings, whose, isHighOnTheLeft)

    if (marble !== null) {
      const x = middleOf(0) + Math.round(marble * each)
      const base = clothAt(plan, tops, marble)
      roundThing(brush, '#5FC4E8', x - 3, base - 5, 6, 6)
      box(brush, '#FFFFFF', x - 1 + Math.round(Math.cos(marble * 9)), base - 3 + Math.round(Math.sin(marble * 9)), 1, 1)
    }
    const end = Math.min(plan.width - 14, middleOf(tables.length - 1) + Math.floor(each / 2) + 4)
    const [x, base] = jug.isOver ? [end - 6, groundAt(end) + 2] : [middleOf(0) + Math.round(jug.along * each), clothAt(plan, tops, jug.along)]
    paintJug(brush, x, base, jug.isDown || jug.isOver)
    // And there he is.
    if (jug.isDown || jug.isOver)
      brush.drawImage(paintGull('looking'), Math.min(plan.width - 13, x + 9), base - 10)
  }
}

/** One cloth, all the way down, over the boards and all. */
function paintCloth(brush: Brush, plan: RowPlan, tops: readonly number[], main: string) {
  const { left, each } = plan
  const wide = each * tops.length
  for (let across = 0; across < wide; across++) {
    const y = clothAt(plan, tops, across / each - 0.5)
    box(brush, PLUM, left + across, y, 1, 5)
    box(brush, '#FFFFFF', left + across, y + 1, 1, 1)
    box(brush, across % 8 < 4 ? main : CREAM, left + across, y + 2, 1, 2)
  }
}

/** A number under each on the quay, and the one you are at lit up. */
function paintNumbers(brush: Brush, { middleOf, groundAt }: RowPlan, at: number) {
  for (let table = 0; table < DISHES.length; table++) {
    const [x, y] = [middleOf(table) - 1, groundAt(middleOf(table)) + 3]
    if (table === at) {
      outlined(brush, YELLOW, x - 4, y - 2, 11, 9)
      box(brush, PLUM, x, y - 4, 3, 1)
      box(brush, PLUM, x + 1, y - 5, 1, 1)
    }
    write(brush, String(table + 1), x, y, table === at ? PLUM : CREAM)
  }
}

/** The ones you have left, at the high end, where there is room for them. */
function paintPile(brush: Brush, { width, height }: RowPlan, rings: longTableGame.RingsUnder, whose: Whose, isOnTheLeft: boolean) {
  const count = longTableGame.ringsLeft(rings)
  for (let one = 0; one < count; one++) {
    const [stack, up] = [Math.floor(one / 4), one % 4]
    const x = isOnTheLeft ? 3 + stack * 9 : width - 11 - stack * 9
    ring(brush, x, height - 4 - up * 3, whose, 8)
  }
}
