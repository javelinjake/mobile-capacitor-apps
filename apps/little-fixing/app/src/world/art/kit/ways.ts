import type { Brush } from '../paint'
import type { Tone } from './colours'
import { box, CORAL, outlined, picture, PLUM, shade } from '../paint'
import { tones } from './colours'
import { line } from './shapes'

/** Ways in and out of a room, and what is on the floor by them. */

/** Out through the front wall, standing open: 20 wide and as deep as the wall. `y` is the bottom of the floor. The door is folded back at the right. */
export function wayOut(brush: Brush, x: number, y: number, { wide = 20, front = 12, door = 'yellow', step = '#E8D3A6' }: { wide?: number, front?: number, door?: Tone, step?: string } = {}) {
  box(brush, step, x + 1, y, wide - 2, front)
  box(brush, 'rgba(32, 18, 58, 0.16)', x + 1, y + front - 5, wide - 2, 1)
  box(brush, PLUM, x, y, 1, front)
  box(brush, PLUM, x + wide - 1, y, 1, front)
  outlined(brush, tones(door).main, x + wide - 1, y - 1, 4, front + 1)
  box(brush, tones(door).light, x + wide, y, 1, front - 1)
}

/** Out through a side wall, into the next room. 10 wide, `tall` high. `x` is the left edge of the wall, `y` the top of the gap. */
export function sideWay(brush: Brush, x: number, y: number, { side = 'right', tall = 20, floor = '#C98B56', wood = 'cream' }: { side?: 'left' | 'right', tall?: number, floor?: string, wood?: Tone } = {}) {
  const { main, shade: dark } = tones(wood)
  box(brush, floor, x, y, 10, tall)
  shade(brush, x, y, 10, 4, 0.24)
  shade(brush, side === 'right' ? x + 5 : x, y, 5, tall, 0.18)
  // The two posts of the frame, seen from above. The far one shows its face.
  box(brush, PLUM, x - 1, y - 5, 12, 6)
  box(brush, main, x, y - 4, 10, 2)
  box(brush, dark, x, y - 2, 10, 2)
  box(brush, PLUM, x - 1, y + tall, 12, 3)
  box(brush, main, x, y + tall + 1, 10, 2)
}

/** A shut door in the back wall, 22 by 32 with its frame. `y` is the top, so its feet are at `y + 32`. */
export function backDoor(brush: Brush, x: number, y: number, { door = 'teal', frame = 'cream', glass = false }: { door?: Tone, frame?: Tone, glass?: boolean } = {}) {
  const wood = tones(door)
  doorFrame(brush, x, y, 22, 32, frame)
  box(brush, wood.main, x + 3, y + 3, 16, 29)
  box(brush, wood.light, x + 3, y + 3, 16, 1)
  box(brush, wood.shade, x + 18, y + 3, 1, 29)
  if (glass) {
    box(brush, wood.shade, x + 5, y + 6, 12, 12)
    box(brush, '#A9D6E8', x + 6, y + 7, 10, 10)
    box(brush, '#D3EEF6', x + 6, y + 7, 4, 5)
  }
  for (const panel of glass ? [21] : [6, 19]) {
    const tall = panel === 6 ? 11 : 10
    for (const across of [5, 12]) {
      box(brush, wood.shade, x + across, y + panel, 5, tall)
      box(brush, wood.main, x + across + 1, y + panel + 1, 4, tall - 1)
    }
  }
  box(brush, PLUM, x + 15, y + 18, 3, 3)
  box(brush, '#FFE08A', x + 15, y + 18, 2, 2)
}

/** An open way through the back wall, dark inside: 22 by 32 unless you say. For a pantry, a ghost train, a room behind. */
export function backWay(brush: Brush, x: number, y: number, { wide = 22, tall = 32, frame = 'cream', inside = '#3E2A3A' }: { wide?: number, tall?: number, frame?: Tone, inside?: string } = {}) {
  doorFrame(brush, x, y, wide, tall, frame)
  box(brush, inside, x + 3, y + 3, wide - 6, tall - 3)
  shade(brush, x + 3, y + 3, wide - 6, 6, 0.4)
}

function doorFrame(brush: Brush, x: number, y: number, wide: number, tall: number, frame: Tone) {
  const { light, main, shade: dark } = tones(frame)
  box(brush, PLUM, x, y, wide, tall)
  box(brush, main, x + 1, y + 1, wide - 2, tall - 1)
  box(brush, light, x + 1, y + 1, wide - 2, 1)
  box(brush, dark, x + wide - 2, y + 2, 1, tall - 2)
}

/** Strips of plastic, or beads, over a way through: laid over `backWay`. 16 by 24. */
export function beads(brush: Brush, x: number, y: number, colours: readonly string[] = [CORAL, '#F2B53A', '#48BDAA'], wide = 16) {
  for (let across = 0; across < wide; across += 2) {
    const long = 22 + (across * 3) % 5
    for (let bead = 0; bead < long; bead += 3)
      box(brush, colours[(across / 2 + bead / 3) % colours.length]!, x + across, y + bead, 1, 2)
  }
}

const TREADS = {
  wood: ['#5E3E33', '#7A5238', '#94663F', '#AE7C4A', '#C99257', '#E0A968'],
  stone: ['#5C5468', '#726A7E', '#8B8396', '#A39BAC', '#BBB3C1', '#D5CDD6'],
  iron: ['#3A3458', '#4A4668', '#5E5C80', '#747598', '#8D91B0', '#ABB2CA'],
}

/** Stairs going up and away in the back wall, 38 by 49 with their posts. `x`, `y` is the top left. Stand them so `y + 49` is just past the foot of the wall. */
export function stairsUp(brush: Brush, x: number, y: number, { kind = 'wood', runner = 'coral', frame = 'cream' }: { kind?: keyof typeof TREADS, runner?: Tone | 'none', frame?: Tone } = {}) {
  const left = x + 5
  const top = y + 3
  box(brush, PLUM, left - 1, top - 1, 30, 48)
  box(brush, '#3E2A3A', left, top, 28, 46)
  TREADS[kind].forEach((tread, step) => {
    const down = top + 6 + step * 7 - Math.floor(step / 3)
    const inset = Math.max(0, 5 - step)
    box(brush, tread, left + inset, down, 28 - inset * 2, 4)
    shade(brush, left + inset, down + 4, 28 - inset * 2, 4, 0.35)
    if (runner !== 'none') {
      const cloth = tones(runner)
      box(brush, step > 3 ? cloth.main : cloth.shade, left + 9, down, 10, 4)
      box(brush, cloth.dark, left + 9, down + 4, 10, 4)
    }
  })
  const wood = tones(frame)
  box(brush, wood.main, left - 3, top - 3, 34, 3)
  for (const side of [left - 4, left + 28]) {
    box(brush, PLUM, side - 1, top - 3, 1, 50)
    box(brush, wood.main, side, top - 3, 3, 49)
    box(brush, wood.shade, side + 3, top - 3, 1, 49)
  }
}

/** Stairs going down through the front wall, 28 by 38, a post at each side. `y` is the bottom of the floor, and the wall below has to be 20 deep. */
export function stairsDown(brush: Brush, x: number, y: number, { kind = 'wood', runner = 'coral', post = 'honey' }: { kind?: keyof typeof TREADS, runner?: Tone | 'none', post?: Tone } = {}) {
  box(brush, PLUM, x + 3, y - 1, 22, 21)
  const treads = [...TREADS[kind]].reverse()
  for (let step = 0; step < 5; step++) {
    box(brush, treads[step]!, x + 4, y + step * 4, 20, 3)
    if (runner !== 'none')
      box(brush, step < 2 ? tones(runner).main : step < 4 ? tones(runner).shade : tones(runner).dark, x + 10, y + step * 4, 8, 3)
  }
  for (const side of [x, x + 23]) {
    outlined(brush, tones(post).shade, side, y - 15, 5, 17)
    outlined(brush, tones(post).main, side - 1, y - 18, 7, 5)
  }
}

/** An iron stair winding up through the ceiling, for the lighthouse and the dome. A sprite, 36 by 72, two tiles wide, feet at the bottom. */
export function paintSpiralStair() {
  return picture(36, 72, (brush) => {
    shade(brush, 4, 67, 28, 4)
    const steps = Array.from({ length: 10 }, (_, step) => {
      const turn = step * 0.66 + 0.4
      return { x: 17 + Math.round(15 * Math.cos(turn)), y: 62 - step * 6 + Math.round(3 * Math.sin(turn)), isInFront: Math.sin(turn) > 0 }
    })
    const handrail = (isInFront: boolean) => steps.forEach((step, index) => {
      const next = steps[index + 1]
      if (!next || step.isInFront !== isInFront)
        return
      line(brush, PLUM, step.x, step.y - 11, next.x, next.y - 11, 2)
      line(brush, isInFront ? '#C2C7DA' : '#8D91B0', step.x, step.y - 11, next.x, next.y - 11)
    })
    // The far half of the turn, then the pole, then the near half.
    handrail(false)
    for (const { x, y } of steps.filter(({ isInFront }) => !isInFront))
      tread(brush, x, y, '#6C6A8C', '#8D91B0')
    box(brush, PLUM, 15, 0, 6, 68)
    box(brush, '#7D74A8', 16, 0, 1, 67)
    box(brush, '#5A5280', 17, 0, 3, 67)
    for (const { x, y } of steps.filter(({ isInFront }) => isInFront))
      tread(brush, x, y, '#8D91B0', '#C2C7DA')
    handrail(true)
    outlined(brush, '#4A4370', 10, 65, 16, 5)
  })
}

/** One step, from the pole out to its end, and the rod that holds up the handrail there. */
function tread(brush: Brush, x: number, y: number, main: string, light: string) {
  const left = Math.min(x, 14)
  const wide = Math.max(x, 21) - left
  box(brush, PLUM, x, y - 10, 1, 11)
  outlined(brush, main, left, y, wide, 5)
  box(brush, light, left + 1, y + 1, wide - 2, 1)
}

/** A mat to wipe your feet on. 24 by 11 unless you say. In teal it is the one in the kitchen. */
export function mat(brush: Brush, x: number, y: number, { tone = 'teal', wide = 24 }: { tone?: Tone, wide?: number } = {}) {
  const { light, main, shade: dark } = tones(tone)
  outlined(brush, main, x, y, wide, 11)
  box(brush, light, x + 2, y + 2, wide - 4, 1)
  box(brush, dark, x + 2, y + 8, wide - 4, 1)
  for (let bristle = x + 3; bristle < x + wide - 3; bristle += 4)
    box(brush, light, bristle, y + 5, 2, 1)
}

/** A rug of any size, fringed at both ends. The fringe is 2 pixels more at each side. No outline, because it is floor. */
export function rug(brush: Brush, x: number, y: number, width: number, height: number, { tone = 'coral', trim = '#FFE1B0' }: { tone?: Tone, trim?: string } = {}) {
  const { light, main, shade: dark } = tones(tone)
  for (let thread = y + 1; thread < y + height; thread += 3) {
    box(brush, trim, x - 2, thread, 2, 1)
    box(brush, trim, x + width, thread, 2, 1)
  }
  box(brush, main, x, y, width, height)
  box(brush, dark, x, y + height - 1, width, 1)
  box(brush, light, x + 3, y + 3, width - 6, height - 6)
  if (height < 30) {
    for (const stripe of [x + 6, x + width - 8])
      box(brush, trim, stripe, y + 3, 2, height - 6)
    return
  }
  box(brush, trim, x + 9, y + 9, width - 18, height - 18)
  box(brush, light, x + 12, y + 12, width - 24, height - 24)
  const wide = Math.round(width / 10) * 2
  const tall = Math.round((height - 24) / 6) * 2
  box(brush, trim, x + Math.round((width - wide) / 2), y + Math.round((height - tall) / 2), wide, tall)
}
