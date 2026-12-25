import type { Brush } from '../paint'
import { FLOORS } from '../kit/floors'
import { floorLampLit, wallLamp, wallLampLit } from '../kit/lamps'
import { roomPicture, roundShell } from '../kit/rooms'
import { oval } from '../kit/shapes'
import { mat, wayOut } from '../kit/ways'
import { box, outlined, picture, PLUM, scatter, shade } from '../paint'

/**
 * Inside the dome, 17 by 9 and round. A stone wall, a blue rail that the roof runs round on, and then the roof, going up
 * and in until you cannot see it.
 */

const SHAPE = { across: 17, down: 9, tall: 94, front: 12 }
const DEEP = 46
export const DOME_PICTURE = roomPicture(SHAPE)
const { left, top, width, height } = DOME_PICTURE

/** The rail, up the wall from the floor. */
export const RAIL = { y: -45, tall: 9 }
/** The way through the roof: how wide, and where it stops, which is just over the rail. */
export const SLIT = { wide: 42, y: -92, tall: 47 }

/** The lamp on the kitchen wall. */
export const WALL_LAMP = { x: 62, y: -30 }
/** A brass one over the star map, so that you can see to put pins in. */
export const MAP_LAMP = { x: 218, y: -49 }
export const FLOOR_LAMP = { x: 224, feet: 97 }

export function paintDome() {
  return picture(width, height, (brush) => {
    roundShell(brush, SHAPE, { deep: DEEP, wall, foot: { tall: 7, paint: foot }, floor: FLOORS.planks, frame: '#263557' })
    brush.translate(left, top)
    inlay(brush)
    mat(brush, 124, 130, { tone: 'navy' })
    wallLamp(brush, WALL_LAMP.x, WALL_LAMP.y)
    outlined(brush, '#E9B13F', MAP_LAMP.x, MAP_LAMP.y, 20, 4)
    slippers(brush)
    wayOut(brush, 126, 144, { door: 'navy', wide: 20 })
  })
}

/** Painted flat, and the shell bends it round. */
function wall(brush: Brush, x: number, y: number, wide: number, tall: number) {
  const rail = y + tall + 7 + RAIL.y
  plates(brush, x, y, wide, rail - y)
  outlined(brush, '#4F6FA8', x - 1, rail, wide + 2, RAIL.tall)
  box(brush, '#8FA9D8', x, rail + 1, wide, 1)
  box(brush, '#33456E', x, rail + 6, wide, 2)
  for (let bolt = 6; bolt < wide; bolt += 14)
    box(brush, '#A9BCE4', x + bolt, rail + 3, 2, 2)
  blocks(brush, x, rail + RAIL.tall, wide, y + tall - rail - RAIL.tall)
}

const IRON = { face: '#7F88BC', light: '#949DCD', dark: '#646CA0', seam: '#525A8C' }

/** The roof from underneath: iron plates in rows, darker as they go up. */
function plates(brush: Brush, x: number, y: number, wide: number, tall: number) {
  box(brush, IRON.face, x, y, wide, tall)
  box(brush, IRON.dark, x, y, wide, 14)
  for (let row = 0; row * 16 < tall; row++) {
    const line = y + tall - 2 - row * 16
    box(brush, IRON.seam, x, line, wide, 1)
    box(brush, IRON.light, x, line + 1, wide, 1)
    for (let rivet = 3; rivet < wide; rivet += 8)
      box(brush, IRON.dark, x + rivet, line - 2, 1, 1)
  }
  // The ribs lean in towards the top.
  for (let rib = -4; rib <= 4; rib++) {
    for (let up = 0; up < tall; up++) {
      const across = Math.round(x + wide / 2 + rib * 34 * (1 - up / tall * 0.26))
      box(brush, IRON.seam, across, y + tall - 1 - up, 2, 1)
      box(brush, IRON.light, across + 2, y + tall - 1 - up, 1, 1)
    }
  }
}

function blocks(brush: Brush, x: number, y: number, wide: number, tall: number) {
  box(brush, '#D6CFD8', x, y, wide, tall)
  shade(brush, x, y, wide, 3, 0.2)
  for (let row = 0; row * 9 < tall; row++) {
    box(brush, '#B5ACBE', x, y + row * 9, wide, 1)
    for (let across = row % 2 === 0 ? 0 : 11; across < wide; across += 22) {
      box(brush, '#B5ACBE', x + across, y + row * 9, 1, 9)
      if (scatter(across, row, 671) > 0.7)
        box(brush, '#E6E0E8', x + across + 1, y + row * 9 + 1, 21, 8)
    }
  }
}

function foot(brush: Brush, x: number, y: number, wide: number, tall: number) {
  box(brush, '#4F6FA8', x, y, wide, tall)
  box(brush, '#8FA9D8', x, y, wide, 1)
  box(brush, '#33456E', x, y + tall - 2, wide, 2)
}

/** What the telescope stands on, 9 tiles across: the floor has a compass in it. North is up the page, and worn. */
const INLAY = { x: 152, y: 84, wide: 132, tall: 76 }

function inlay(brush: Brush) {
  const { x, y, wide, tall } = INLAY
  const ring = (colour: string, inset: number) => oval(brush, colour, Math.round(x - wide / 2 + inset), Math.round(y - tall / 2 + inset * 0.6), Math.round(wide - inset * 2), Math.round(tall - inset * 1.2))
  ring('#5E4A66', 0)
  ring('#E9B13F', 1)
  ring('#5E4A66', 3)
  ring('#33456E', 4)
  ring('#4F6FA8', 14)
  ring('#33456E', 15)
  // Eight points, long and short by turns.
  for (let point = 0; point < 16; point++) {
    const turn = point / 16 * Math.PI * 2
    const [from, to] = point % 4 === 0 ? [0.3, 0.93] : point % 2 === 0 ? [0.4, 0.74] : [0.82, 0.9]
    for (let along = from; along < to; along += 0.02) {
      const size = point % 4 === 0 ? Math.max(1, Math.round((to - along) * 6)) : 1
      box(brush, point % 4 === 0 ? '#FFE08A' : '#8FA9D8', Math.round(x + Math.sin(turn) * along * wide / 2 - size / 2), Math.round(y - Math.cos(turn) * along * tall / 2), size, 1)
    }
  }
  for (let star = 0; star < 26; star++) {
    const turn = scatter(star, 1, 673) * Math.PI * 2
    const out = 0.35 + scatter(star, 2, 673) * 0.5
    box(brush, '#C9CBF0', Math.round(x + Math.cos(turn) * out * wide / 2), Math.round(y + Math.sin(turn) * out * tall / 2), 1, 1)
  }
}

/** By the bed, and pointing at the telescope. */
function slippers(brush: Brush) {
  for (const y of [101, 107]) {
    outlined(brush, '#C94F6D', 224, y, 9, 5)
    box(brush, '#F4B7C6', 229, y + 1, 3, 3)
  }
}

export function paintDomeLit() {
  return picture(width, height, (brush) => {
    brush.translate(left, top)
    wallLampLit(brush, WALL_LAMP.x, WALL_LAMP.y)
    box(brush, '#FFF3C4', MAP_LAMP.x + 1, MAP_LAMP.y + 3, 18, 1)
    floorLampLit(brush, FLOOR_LAMP.x, FLOOR_LAMP.feet - 43)
    // Under the pan.
    box(brush, '#8FD6F2', 58, 22, 6, 1)
  })
}

/** The step the telescope stands on, 52 by 18, so nobody kicks it. */
export function paintPlinth() {
  return picture(52, 20, (brush) => {
    shade(brush, 0, 14, 52, 6, 0.3)
    oval(brush, PLUM, 0, 2, 52, 17)
    oval(brush, '#8B8398', 1, 3, 50, 15)
    oval(brush, PLUM, 0, 0, 52, 15)
    oval(brush, '#D6CFD8', 1, 1, 50, 13)
    oval(brush, '#B5ACBE', 6, 3, 40, 9)
  })
}
