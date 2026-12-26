import type { Who } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import type { Below } from './village-below'
import { addLight, paintGlow } from '../../kit/glow'
import { box, picture, scatter } from '../../paint'
import { paintPerson, paintPlayer } from '../../people'
import { lightsFor, paintBelow, planBelow } from './village-below'

/** The top of the hill, from behind everybody: their backs, the village a long way down, and the light coming round. */

const APART = 13

/** The brow of the hill, and everybody along it with a lamp at their feet. You are in the middle. */
function paintEverybody(width: number, who: readonly Who[]): HTMLCanvasElement {
  const tall = 44
  return picture(width, tall, (brush) => {
    const top = (x: number) => 14 + Math.round(5 * Math.cos((x / width) * Math.PI * 2) ** 2)
    for (let x = 0; x < width; x++) {
      box(brush, '#16243C', x, top(x), 1, tall)
      box(brush, '#3A5470', x, top(x), 1, 1)
      if (scatter(x, 1, 1061) < 0.4)
        box(brush, '#2A4058', x, top(x) - 1 - Math.floor(scatter(x, 2, 1061) * 2), 1, 2)
    }
    const middle = Math.round(width / 2)
    const inFront = Math.floor((width / 2 - 8) / APART) * 2
    const [front, back] = [who.slice(0, inFront), who.slice(inFront)]
    const place = (index: number, apart: number) => (index % 2 === 0 ? -1 : 1) * (Math.floor(index / 2) + 1) * apart
    back.forEach((one, index) => brush.drawImage(paintPerson(one).up.stand, middle - 7 + place(index, APART) - (index % 2 === 0 ? -6 : 6), 2))
    front.forEach((one, index) => brush.drawImage(paintPerson(one).up.stand, middle - 7 + place(index, APART), 10 + index % 3))
    brush.drawImage(paintPlayer().up.stand, middle - 7, 12)
    // It is dark, and they have their backs to the lamps.
    brush.globalCompositeOperation = 'source-atop'
    box(brush, 'rgba(18, 22, 66, 0.34)', 0, 0, width, tall)
    brush.globalCompositeOperation = 'source-over'
    for (let lamp = middle % 30; lamp < width; lamp += 30) {
      addLight(brush, paintGlow(15, 9, '#FFB75A', 0.5), lamp, 37)
      box(brush, '#FFE7A6', lamp - 1, 35, 3, 4)
      box(brush, '#2A1F3D', lamp - 1, 34, 3, 1)
    }
  })
}

/** Once round in this long. Nobody has ever wanted it quicker. */
export const ROUND = 9
/** Where it is pointing as it comes on: along the shore, and a little towards you. */
const START = Math.PI * 0.86
/** Seconds from one light coming on to the next. */
const ONE_BY_ONE = 0.09

const STEP = 3

/** One arm of it, from the lamp out over the land or the sea, wider as it goes. It is nearly flat, because you are higher than it is. */
function beam(brush: Brush, { lamp, width }: Below, turn: number, strength: number) {
  const reach = width * 1.1
  // Going away from you over the sea it is short and thin. Coming this way it is neither.
  const isAway = Math.sin(turn) < 0
  const [across, down] = [Math.cos(turn), Math.sin(turn) * (isAway ? 0.05 : 0.34)]
  const long = Math.max(Math.abs(across), Math.abs(down)) * reach
  if (long < 12)
    return
  for (const [wide, tone] of [[1, 0.12], [0.5, 0.15]] as const) {
    for (let out = 4; out < long; out += STEP) {
      const part = out / long
      brush.fillStyle = `rgba(255, 236, 178, ${tone * strength * (1 - part * (isAway ? 1 : 0.6))})`
      const half = Math.max(1, Math.round((2 + part * 26) * wide * (0.45 + Math.abs(down) * 1.6)))
      const [x, y] = [Math.round(lamp.x + across * reach * part), Math.round(lamp.y + 1 + down * reach * part)]
      if (Math.abs(across) * reach >= long - 0.01)
        brush.fillRect(across > 0 ? x : x - STEP, y - half, STEP, half * 2)
      else
        brush.fillRect(x - half * 2, y, half * 4, STEP)
    }
  }
}

export interface HillShown {
  /** When you turned round to look. Your lights come on one by one after that. */
  looked: number
  /** When the light began to go round, or null while it is pointing out to sea, waiting for everybody. */
  round: number | null
}

export function createHill(width: number, height: number, { who, mended, isLit }: { who: readonly Who[], mended: number, isLit: boolean }) {
  const below = planBelow(width, height)
  const [village, people] = [paintBelow(below, isLit), paintEverybody(width, who)]
  const lights = lightsFor(below, mended)
  const glow = paintGlow(5, 4, '#FFC870', 0.85)
  const [flare, wash] = [paintGlow(34, 26, '#FFF0C0', 0.75), paintGlow(Math.round(width * 0.62), Math.round(height * 0.42), '#FFE2A0', 0.3)]

  /** With things calm all of them are on at once, and the light is pointing at the village and stays there. */
  return (brush: Brush, { looked, round }: HillShown, seconds: number, isCalm: boolean) => {
    brush.drawImage(village, 0, 0)
    const on = isCalm ? lights.length : Math.min(lights.length, Math.floor((seconds - looked) / ONE_BY_ONE))
    for (const { x, y } of lights.slice(0, on)) {
      addLight(brush, glow, x, y)
      box(brush, '#FFF3C4', x, y, 1, 1)
    }
    if (isLit) {
      // Half way round it is out over the sea. A quarter of the way, it is looking straight at you.
      const turn = isCalm || round === null ? START : (seconds - round) / ROUND * Math.PI * 2 + START
      const facing = Math.max(0, Math.sin(turn))
      if (round !== null) {
        brush.save()
        brush.globalCompositeOperation = 'lighter'
        beam(brush, below, turn, facing > 0 ? 1 : 0.7)
        brush.restore()
        addLight(brush, wash, below.lamp.x, below.brow - 14, facing ** 3)
      }
      addLight(brush, flare, below.lamp.x, below.lamp.y + 1, round === null ? 0.35 : 0.45 + 0.55 * facing)
    }
    brush.drawImage(people, 0, height - people.height)
  }
}
