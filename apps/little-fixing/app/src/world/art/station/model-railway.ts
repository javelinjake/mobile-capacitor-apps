import type { Brush } from '../paint'
import { tones } from '../kit/colours'
import { oval } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade } from '../paint'

/** The 4:15: the whole village in a glass case, 64 by 42, with a line round it and a lighthouse that has never once gone out. */

export const ROUND = 16
const CASE = { width: 64, height: 42 }
/** The middle of the line round it, and how far it goes each way. */
const LOOP = { x: 32, y: 16, across: 24, down: 7 }

/** `step` is how far round the engine is, out of 16. In pieces, the engine has gone on ahead and left the carriages. */
export function paintModelRailway(look: string) {
  const isApart = look === 'broken'
  return picture(CASE.width, CASE.height, (brush) => {
    table(brush)
    outlined(brush, '#79C267', 1, 1, 62, 27)
    oval(brush, '#5FA952', 6, 6, 52, 21)
    oval(brush, '#79C267', 11, 10, 42, 13)
    for (let sleeper = 0; sleeper < 44; sleeper++) {
      const { x, y } = onLine(sleeper / 44)
      box(brush, sleeper % 2 === 0 ? '#6E4F3C' : '#C9CED8', x, y + 2, 2, 2)
    }
    village(brush)
    const engine = isApart ? 0.86 : Number(look) / ROUND
    const wagons = isApart ? [0.3, 0.375] : [engine - 0.085, engine - 0.16]
    const pieces = [{ at: engine, colour: '#2B9C8F', isEngine: true }, ...wagons.map(at => ({ at, colour: CORAL, isEngine: false }))]
    // The far side of the line first, so the near side goes in front.
    for (const piece of pieces.map(({ at, ...rest }) => ({ ...rest, ...onLine(at) })).sort((a, b) => a.y - b.y))
      rolling(brush, piece.x, piece.y, piece.colour, piece.isEngine)
    glass(brush)
  })
}

function onLine(turn: number) {
  const angle = turn * Math.PI * 2
  return { x: LOOP.x + Math.round(Math.cos(angle) * LOOP.across), y: LOOP.y + Math.round(Math.sin(angle) * LOOP.down) }
}

function rolling(brush: Brush, x: number, y: number, colour: string, isEngine: boolean) {
  outlined(brush, colour, x - 4, y - 4, 9, 7)
  box(brush, 'rgba(255, 255, 255, 0.4)', x - 3, y - 3, 7, 1)
  if (isEngine) {
    box(brush, PLUM, x + 1, y - 6, 3, 3)
    box(brush, '#FFE08A', x - 2, y - 2, 2, 2)
    return
  }
  for (const pane of [-2, 0, 2])
    box(brush, CREAM, x + pane, y - 2, 1, 2)
}

/** Three houses, a tree, a bit of sea, and the light. */
function village(brush: Brush) {
  oval(brush, '#3FA3C4', 37, 13, 15, 8)
  for (const [x, y, wall, roof] of [[17, 12, '#C46A50', '#5A6FA8'], [24, 14, '#FFF3DC', '#C4603C'], [30, 11, '#B9D3DC', '#2B8C7E']] as const) {
    box(brush, roof, x, y, 6, 2)
    box(brush, wall, x + 1, y + 2, 4, 3)
    box(brush, PLUM, x + 2, y + 3, 1, 2)
  }
  box(brush, '#2F8A57', 14, 16, 3, 3)
  for (let band = 0; band < 4; band++)
    box(brush, band % 2 === 0 ? CREAM : CORAL, 43, 8 + band * 2, 4, 2)
  box(brush, '#33456E', 42, 7, 6, 1)
  box(brush, '#FFF3C4', 43, 4, 4, 3)
  box(brush, '#FFE08A', 40, 5, 2, 1)
  box(brush, '#FFE08A', 48, 5, 2, 1)
  box(brush, '#33456E', 43, 3, 4, 1)
}

/** Dark wood with a brass plate, and short legs. */
function table(brush: Brush) {
  const wood = tones('walnut')
  shade(brush, 1, 38, 62, 4)
  outlined(brush, wood.main, 0, 26, 64, 14)
  box(brush, wood.light, 1, 27, 62, 1)
  box(brush, wood.shade, 1, 35, 62, 4)
  outlined(brush, '#FFE08A', 22, 29, 20, 5)
  box(brush, '#8A661A', 25, 31, 14, 1)
}

function glass(brush: Brush) {
  for (const [x, y, width, height] of [[0, 0, 64, 1], [0, 0, 1, 28], [63, 0, 1, 28]] as const)
    box(brush, PLUM, x, y, width, height)
  box(brush, 'rgba(200, 232, 242, 0.22)', 1, 1, 62, 26)
  box(brush, '#DDF4F7', 1, 1, 62, 1)
  for (let row = 0; row < 24; row++) {
    box(brush, 'rgba(255, 255, 255, 0.4)', 20 - Math.floor(row / 2), 2 + row, 4, 1)
    box(brush, 'rgba(255, 255, 255, 0.4)', 27 - Math.floor(row / 2), 2 + row, 1, 1)
  }
}
