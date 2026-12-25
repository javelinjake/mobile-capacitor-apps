import type { Brush } from '../../paint'
import { box } from '../../paint'
import { boat, halo } from './bits'
import { LAMP, SHORE } from './places'
import { onWater } from './shore-sea'

/** The light itself, going round over the shore, and what moves on the water. */

interface Point { x: number, y: number }
/** The beam is made of strips this wide, so its edge is a run of steps. */
const STEP = 3
/** Half of what it lights where it lands. */
const POOL = { across: 78, down: 40 }

/** Every strip of the beam, from the lamp to where it falls, and the pool it makes there. */
function strips({ x: toX, y: toY }: Point, width: number, put: (x: number, y: number, width: number, height: number) => void) {
  const [across, down] = [toX - LAMP.x, toY - LAMP.y]
  const isLevel = Math.abs(across) > Math.abs(down)
  const long = Math.max(Math.abs(across), Math.abs(down))
  for (let out = 0; out < long; out += STEP) {
    const part = out / long
    const half = Math.round((4 + part * (POOL.down - 6)) * width)
    const [x, y] = [Math.round(LAMP.x + across * part), Math.round(LAMP.y + down * part)]
    if (isLevel)
      put(across > 0 ? x : x - STEP, y - half, STEP, half * 2)
    else
      put(x - half, down > 0 ? y : y - STEP, half * 2, STEP)
  }
  for (let row = -POOL.down; row < POOL.down; row += STEP) {
    const half = Math.round(Math.sqrt(Math.max(0, 1 - (row / POOL.down) ** 2)) * POOL.across * width)
    put(Math.round(toX) - half, Math.round(toY) + row, half * 2, STEP)
  }
}

/** Shows the lit village inside the beam, and nothing outside it. `corner` is where the view starts in the long picture. */
export function paintBeam(brush: Brush, lit: HTMLCanvasElement, corner: Point, to: Point, strength: number) {
  brush.save()
  brush.translate(-corner.x, -corner.y)
  brush.beginPath()
  strips(to, 1, (...strip) => brush.rect(...strip))
  brush.clip()
  brush.globalAlpha = strength
  brush.drawImage(lit, 0, 0)
  brush.restore()

  brush.save()
  brush.translate(-corner.x, -corner.y)
  for (const [width, tone] of [[1, 0.1], [0.55, 0.12]] as const) {
    brush.beginPath()
    strips(to, width, (...strip) => brush.rect(...strip))
    brush.fillStyle = `rgba(255, 238, 178, ${tone * strength})`
    brush.fill()
  }
  brush.restore()
}

/** The lamp behind its glass, brighter as the beam comes round to face you. */
export function paintLampOn(brush: Brush, corner: Point, to: Point | null) {
  const x = LAMP.x - corner.x
  const y = LAMP.y - corner.y
  const facing = to && to.y > SHORE.horizon ? Math.max(0, 1 - Math.abs(to.x - LAMP.x) / 420) : 0
  halo(brush, x, y, 30 + facing * 34, 0.16 + facing * 0.08, '255, 236, 170')
  box(brush, '#FFE9A8', x - 9, y - 9, 18, 18)
  box(brush, '#FFFFFF', x - 5, y - 6, 10, 12)
}

/** Mags’s boat with its lamp lit. */
export function paintRedBoat(brush: Brush, { x, y }: Point) {
  halo(brush, x + 8, y - 30, 24, 0.14)
  boat(brush, x, y, ['#B5423F', '#7E2C36'], true)
  box(brush, '#FFF3C4', x + 7, y - 33, 3, 3)
  onWater(brush, x + 8, y + 4, 26, '#FFD98A')
}

/** Lamps a long way out, each with its bit of light on the water. */
export function paintFarBoats(brush: Brush, corner: Point, boats: readonly number[]) {
  boats.forEach((at, index) => {
    const x = at - corner.x
    const y = SHORE.horizon - corner.y - 1 - index % 2
    box(brush, 'rgba(255, 217, 138, 0.28)', x - 2, y - 1, 6, 4)
    box(brush, '#FFF3C4', x, y, 2, 2)
    box(brush, 'rgba(255, 217, 138, 0.5)', x - 1, y + 5 + index % 3, 4, 1)
    box(brush, 'rgba(255, 217, 138, 0.3)', x, y + 9 + index % 2, 3, 1)
  })
}
