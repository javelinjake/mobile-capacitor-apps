import type { Brush } from '../paint'
import { building, buildingLit } from '../kit/buildings'
import { softEdge } from '../kit/edges'
import { fence } from '../kit/fences'
import { arcade } from '../kit/fronts'
import { grass, planks, sand } from '../kit/ground'
import { write } from '../kit/letters'
import { flowers, paintBush, paintTree } from '../kit/nature'
import { pierFront, quayEdge } from '../kit/quay'
import { cobbles, kerb, pavement, roadEdges, tramAlong } from '../kit/roads'
import { within } from '../kit/shapes'
import { streetLampLit } from '../kit/street-things'
import { reflection, surf, water } from '../kit/water'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, YELLOW } from '../paint'
import { rink } from './dodgems'
import { ARCADE, DECK, END, LAMPS, PIER_PICTURE, ROAD, SHORE } from './layout'

const { left: LEFT, top: TOP, width: WIDE, height: TALL } = PIER_PICTURE
const BOTTOM = TALL - TOP
/** Where the sea comes to, above the pier and below it. */
const TIDE = { above: 124, below: 158 }

/** Painted from the first tile, so x and y are the same numbers here as in the map. */
function fromFirstTile(paint: (brush: Brush) => void) {
  return picture(WIDE, TALL, (brush) => {
    brush.translate(LEFT, TOP)
    paint(brush)
  })
}

/** All of it that stands still, and the sea, which has two frames: one picture for each, and they take turns. */
export function paintPier(frame: number) {
  return fromFirstTile((brush) => {
    water(brush, -LEFT, -TOP, WIDE, TALL, frame, 'sea')
    beach(brush, frame)
    park(brush)
    road(brush)
    promenade(brush)
    legs(brush)
    deck(brush, SHORE, DECK.top, DECK.right - SHORE, DECK.bottom - DECK.top, frame)
    deck(brush, DECK.right, END.top, END.right - DECK.right, END.bottom - END.top, frame)
    edges(brush)
    paintedWords(brush)
    rink(brush)
    building(brush, ARCADE.x, ARCADE.feet, arcade('Arcade', frame))
  })
}

function beach(brush: Brush, frame: number) {
  sand(brush, -LEFT, -TOP, LEFT + TIDE.above, 160)
  surf(brush, TIDE.above, -TOP, 156, 'left', frame)
  sand(brush, -LEFT, 250, LEFT + TIDE.below, BOTTOM - 250)
  surf(brush, TIDE.below, 250, BOTTOM - 250, 'left', frame)
}

const stand = (brush: Brush, what: HTMLCanvasElement, x: number, feet: number) => brush.drawImage(what, x, feet - what.height)

/** Behind the promenade: grass, and a wall to sit on. */
function park(brush: Brush) {
  grass(brush, -LEFT, -TOP, LEFT + 92, 152)
  softEdge(brush, 'grass', 'right', 92, -TOP, 150)
  flowers(brush, -LEFT, -40, LEFT + 80, 100)
  for (const [x, feet, leaves] of [[-40, -14, 'green'], [28, -22, 'lime'], [-30, 58, 'lime'], [46, 44, 'green']] as const) {
    shade(brush, x + 1, feet - 4, 34, 6, 0.2)
    stand(brush, paintTree(leaves), x, feet)
  }
  stand(brush, paintBush('pink'), 6, 20)
  stand(brush, paintBush('yellow'), 12, 74)
  fence(brush, 'stone wall', -LEFT, 94, LEFT + SHORE)
}

function promenade(brush: Brush) {
  pavement(brush, -LEFT, 92, LEFT + SHORE, ROAD.top - 96)
  shade(brush, -LEFT, 92, LEFT + SHORE, 4, 0.2)
  fence(brush, 'stone wall', -LEFT, 94, LEFT + SHORE)
  kerb(brush, -LEFT, ROAD.top - 4, LEFT + SHORE + 12)
}

/** The tram's line stops here, because the land does. */
function road(brush: Brush) {
  const wide = LEFT + SHORE + 12
  cobbles(brush, -LEFT, ROAD.top, wide, ROAD.bottom - ROAD.top)
  roadEdges(brush, -LEFT, ROAD.top, wide, ROAD.bottom - ROAD.top)
  tramAlong(brush, -LEFT, ROAD.rails, LEFT + 114)
  pavement(brush, -LEFT, ROAD.bottom, wide, 10)
  quayEdge(brush, SHORE + 6, ROAD.top - 4, 82, 'right')
  quayEdge(brush, -LEFT, ROAD.bottom + 10, wide, 'below', 8)
  // The buffers: two posts and a red board that means it.
  shade(brush, 108, ROAD.rails + 16, 14, 3)
  for (const y of [ROAD.rails - 8, ROAD.rails + 4])
    outlined(brush, '#33456E', 114, y, 6, 14)
  outlined(brush, CORAL, 109, ROAD.rails - 8, 6, 24)
  box(brush, CREAM, 110, ROAD.rails - 2, 4, 4)
  box(brush, CREAM, 110, ROAD.rails + 6, 4, 4)
}

function legs(brush: Brush) {
  pierFront(brush, SHORE + 12, DECK.bottom, DECK.right - SHORE - 12)
  pierFront(brush, DECK.right, END.bottom, END.right - DECK.right)
}

/** Planks, and the sea moving between them: hardly at all by the shore, and quite a lot by the end. */
export function deck(brush: Brush, x: number, y: number, width: number, height: number, frame: number) {
  planks(brush, x, y, width, height)
  within(brush, x, y, width, height, () => {
    for (let row = Math.floor(y / 8); row * 8 < y + height; row++) {
      for (let cell = Math.floor(x / 26) - 1; cell * 26 < x + width; cell++) {
        const left = cell * 26 + Math.floor(scatter(cell, row, 84) * 12)
        const out = Math.min(1, Math.max(0, (left - SHORE) / (END.right - SHORE)))
        if (scatter(cell, row, 83) < 0.12 + out * 0.6)
          gap(brush, left, row * 8 + 6, 10 + Math.floor(scatter(cell, row, 85) * 12), frame + cell)
      }
    }
  })
}

function gap(brush: Brush, x: number, y: number, wide: number, frame: number) {
  box(brush, '#5E3C28', x - 1, y, wide + 2, 2)
  box(brush, '#2C7F9F', x, y + 1, wide, 1)
  box(brush, '#7FD0E4', x + (frame % 2 === 0 ? 2 : Math.floor(wide / 2)), y + 1, Math.max(3, Math.floor(wide / 3)), 1)
}

/** Where the planks stop, and it is water. */
export function farEdge(brush: Brush, x: number, y: number, wide: number) {
  box(brush, PLUM, x, y - 1, wide, 1)
  box(brush, '#D9A877', x, y, wide, 1)
}

/** The far edge of the planks, and the two sides where it gets narrow. */
function edges(brush: Brush) {
  for (const { x, y, wide } of [{ x: SHORE, y: DECK.top, wide: DECK.right - SHORE }, { x: DECK.right, y: END.top, wide: END.right - DECK.right }])
    farEdge(brush, x, y, wide)
  for (const [y, tall] of [[DECK.top, END.top - DECK.top], [END.bottom, DECK.bottom - END.bottom + 4]] as const)
    box(brush, PLUM, DECK.right, y, 1, tall)
  box(brush, PLUM, END.right, END.top, 1, END.bottom - END.top + 4)
  // A brass strip where the pavement ends, worn by feet.
  box(brush, PLUM, SHORE - 1, DECK.top, 4, DECK.bottom - DECK.top)
  box(brush, YELLOW, SHORE, DECK.top, 2, DECK.bottom - DECK.top)
  box(brush, '#C98622', SHORE + 1, DECK.top, 1, DECK.bottom - DECK.top)
}

const CHALK = 'rgba(255, 243, 220, 0.62)'

function paintedWords(brush: Brush) {
  write(brush, 'walk. do not run.', 128, 226, CHALK)
  write(brush, 'oh, go on then.', 700, 226, CHALK)
  hopscotch(brush, 26, 150)
}

/** In chalk, from the tram to the pier. The last square is a bit of a jump. */
function hopscotch(brush: Brush, x: number, y: number) {
  const squares = [[0, 0, '1'], [13, 0, '2'], [26, -7, '3'], [26, 6, '4'], [39, 0, '5'], [52, -7, '6'], [52, 6, '7'], [65, 0, '8']] as const
  for (const [across, down, number] of squares) {
    for (const [left, top, wide, tall] of [[0, 0, 14, 1], [0, 13, 14, 1], [0, 0, 1, 14], [13, 0, 1, 14]] as const)
      box(brush, CHALK, x + across + left, y + down + top, wide, tall)
    write(brush, number, x + across + 6, y + down + 5, CHALK)
  }
}

/** What shines whatever is mended: the lamps, the arcade, and both of them lying on the sea. */
export function paintPierLit() {
  return fromFirstTile((brush) => {
    for (const { x, feet } of LAMPS)
      streetLampLit(brush, x, feet)
    buildingLit(brush, ARCADE.x, ARCADE.feet, arcade())
    for (const [x, colour] of [[210, '#FFD98A'], [264, '#9BE6D4'], [330, '#FF9A86'], [452, '#FFD98A'], [545, '#FF9A86'], [616, '#FFD98A'], [702, '#9BE6D4']] as const)
      reflection(brush, x, 284, 26, 0, colour)
    reflection(brush, 808, 246, 24)
  })
}
