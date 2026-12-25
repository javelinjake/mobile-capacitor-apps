import type { Brush } from '../paint'
import type { Tone, Tones } from './colours'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, YELLOW } from '../paint'
import { tones } from './colours'
import { panel } from './cupboards'
import { top } from './furniture'
import { writeMiddle } from './letters'
import { line, oval, roundThing } from './shapes'

/** The works, the garage and the workbenches. Sprites, with their shadows, feet on the bottom row. */

const STEEL = tones('steel')
const IRON = tones('iron')

/** A cast iron body: lit along the top and the left, shaded along the bottom. */
function cast(brush: Brush, { light, main, shade: dark }: Tones, x: number, y: number, wide: number, tall: number) {
  outlined(brush, main, x, y, wide, tall)
  box(brush, light, x + 1, y + 1, wide - 2, 1)
  box(brush, light, x + 1, y + 1, 1, tall - 2)
  box(brush, dark, x + 1, y + tall - 3, wide - 2, 2)
}

/** A workbench, 40 by 34 unless you say, with a shelf under it. `vice` puts one at the left; `clutter` leaves shavings and a pencil out. */
export function paintWorkbench({ wide = 40, tone = 'honey', vice = true, clutter = true }: { wide?: number, tone?: Tone, vice?: boolean, clutter?: boolean } = {}) {
  return picture(wide, 34, (brush) => {
    const wood = tones(tone)
    shade(brush, 1, 30, wide - 2, 4)
    outlined(brush, wood.dark, 5, 24, wide - 10, 5)
    box(brush, wood.shade, 6, 25, wide - 12, 1)
    // What is on the shelf underneath.
    outlined(brush, '#E2B07A', 9, 18, 9, 8)
    outlined(brush, tones('coral').main, wide - 18, 20, 9, 6)
    box(brush, PLUM, 5, 17, wide - 10, 3)
    for (const leg of [2, wide - 8]) {
      outlined(brush, wood.shade, leg, 16, 6, 17)
      box(brush, wood.main, leg + 1, 17, 1, 14)
    }
    top(brush, 0, 4, wide, 14, tone)
    if (clutter) {
      for (const [x, y] of [[17, 9], [21, 11], [26, 8], [24, 10]] as const)
        box(brush, '#F7D9A8', x, y, 2, 1)
      box(brush, YELLOW, wide - 12, 9, 6, 1)
      box(brush, PLUM, wide - 13, 9, 1, 1)
    }
    if (vice) {
      outlined(brush, tones('blue').main, 3, 3, 11, 6)
      box(brush, tones('blue').light, 4, 4, 9, 1)
      outlined(brush, STEEL.main, 3, 0, 4, 5)
      outlined(brush, STEEL.main, 9, 0, 4, 5)
      box(brush, PLUM, 5, 9, 5, 7)
      box(brush, STEEL.shade, 6, 9, 3, 5)
      box(brush, STEEL.light, 3, 14, 9, 1)
    }
  })
}

/** A table for printers, 84 by 28 for three of them, in wood or iron. Paint it into the room, not as a sprite, then stand printers on it 28 apart from 2 along, their feet 12 down from its back edge. */
export function paintPrinterTable({ wide = 84, tone = 'honey' }: { wide?: number, tone?: Tone } = {}) {
  return picture(wide, 28, (brush) => {
    const wood = tones(tone)
    shade(brush, 0, 24, wide, 4)
    for (const leg of [2, Math.round(wide / 2) - 4, wide - 10]) {
      outlined(brush, wood.dark, leg, 14, 7, 13)
      box(brush, wood.shade, leg + 1, 15, 1, 10)
    }
    outlined(brush, wood.main, 0, 0, wide, 19)
    box(brush, wood.light, 1, 1, wide - 2, 2)
    box(brush, wood.shade, 1, 14, wide - 2, 4)
  })
}

/** An old lathe, 60 by 42. The work in it turns in two frames. */
export function paintLathe({ tone = 'green', frame = 0 }: { tone?: Tone, frame?: number } = {}) {
  return picture(60, 42, (brush) => {
    const iron = tones(tone)
    shade(brush, 1, 38, 58, 4)
    // Two feet, and the bed across them.
    for (const foot of [2, 43])
      cast(brush, iron, foot, 24, 15, 17)
    cast(brush, iron, 0, 19, 60, 9)
    box(brush, STEEL.light, 16, 20, 42, 1)
    box(brush, STEEL.shade, 16, 22, 42, 1)
    // The head, with its cover and its chuck.
    cast(brush, iron, 1, 2, 18, 18)
    box(brush, iron.dark, 4, 6, 8, 6)
    box(brush, CORAL, 5, 15, 2, 2)
    box(brush, '#5BE0A0', 9, 15, 2, 2)
    outlined(brush, STEEL.main, 18, 5, 5, 13)
    box(brush, frame % 2 === 0 ? STEEL.dark : STEEL.light, 19, 7, 3, 2)
    box(brush, frame % 2 === 0 ? STEEL.dark : STEEL.light, 19, 13, 3, 2)
    // What is being turned, and the shavings.
    outlined(brush, '#C98B56', 22, 8, 21, 7)
    box(brush, '#E9B479', 23, frame % 2 === 0 ? 9 : 10, 19, 1)
    box(brush, '#A2683A', 30, 9, 1, 5)
    box(brush, '#A2683A', 37, 9, 2, 5)
    // The tail, with a wheel to wind.
    cast(brush, iron, 43, 6, 10, 14)
    roundThing(brush, STEEL.main, 52, 7, 8, 10)
    box(brush, PLUM, 55, 11, 2, 2)
    // The tool post.
    outlined(brush, STEEL.shade, 29, 15, 9, 6)
    box(brush, STEEL.light, 30, 16, 7, 1)
    for (const [x, y] of [[26, 29], [30, 34], [35, 31], [24, 36], [38, 36]] as const)
      box(brush, '#F7D9A8', x, y, 2, 1)
  })
}

/** A press, 32 by 60. In the second frame it has come down. */
export function paintPress({ tone = 'coral', frame = 0 }: { tone?: Tone, frame?: number } = {}) {
  return picture(32, 60, (brush) => {
    const iron = tones(tone)
    const down = frame % 2 === 0 ? 0 : 6
    shade(brush, 1, 56, 30, 4)
    // Two pillars with the dark behind them, then the head and the bed.
    box(brush, '#3A3458', 6, 16, 20, 24)
    for (const pillar of [3, 23]) {
      outlined(brush, STEEL.main, pillar, 14, 6, 28)
      box(brush, STEEL.light, pillar + 1, 15, 1, 26)
    }
    outlined(brush, STEEL.shade, 13, 14, 6, 9 + down)
    outlined(brush, iron.shade, 8, 21 + down, 16, 7)
    box(brush, iron.main, 9, 22 + down, 14, 2)
    cast(brush, iron, 0, 0, 32, 17)
    roundThing(brush, CREAM, 11, 4, 9, 9)
    line(brush, PLUM, 15, 8, frame % 2 === 0 ? 13 : 18, 6)
    box(brush, '#FFE08A', 24, 5, 4, 3)
    cast(brush, iron, 0, 38, 32, 21)
    box(brush, STEEL.main, 2, 39, 28, 3)
    outlined(brush, '#C98B56', 11, 35, 10, 5)
    // Stripes, so you mind your fingers.
    for (let stripe = 2; stripe < 29; stripe += 6) {
      box(brush, YELLOW, stripe, 45, 3, 4)
      box(brush, PLUM, stripe + 3, 45, Math.min(3, 30 - stripe - 3), 4)
    }
    outlined(brush, YELLOW, 25, 51, 5, 5)
    outlined(brush, '#5BE0A0', 19, 51, 5, 5)
  })
}

/** A belt for parcels, any width by 26. Two frames of it moving. Without its roller one end has sagged. */
export function paintConveyor({ wide = 96, frame = 0, hasRoller = true }: { wide?: number, frame?: number, hasRoller?: boolean } = {}) {
  return picture(wide, 26, (brush) => {
    shade(brush, 2, 22, wide - 4, 4)
    const gaps = Math.max(1, Math.round((wide - 15) / 28))
    for (let leg = 0; leg <= gaps; leg++) {
      const x = 5 + Math.round(leg * (wide - 15) / gaps)
      outlined(brush, IRON.main, x, 13, 5, 12)
      box(brush, IRON.light, x + 1, 14, 1, 10)
    }
    // The belt, seen from above, with a seam every 12.
    outlined(brush, '#4A4A62', 0, 0, wide, 12)
    box(brush, '#5F6078', 1, 1, wide - 2, 2)
    for (let seam = (frame % 2) * 6 + 3; seam < wide - 2; seam += 12)
      box(brush, '#37374C', seam, 1, 1, 10)
    outlined(brush, STEEL.main, 0, 10, wide, 6)
    box(brush, STEEL.light, 1, 11, wide - 2, 1)
    for (let roller = 5; roller < wide - 8; roller += 12) {
      const isMissing = !hasRoller && roller > wide - 24
      roundThing(brush, isMissing ? '#37374C' : STEEL.shade, roller, 10, 6, 6)
      if (!isMissing)
        box(brush, STEEL.light, roller + (frame % 2 === 0 ? 2 : 3), frame % 2 === 0 ? 12 : 13, 1, 1)
    }
    if (!hasRoller) {
      box(brush, 'rgba(32, 18, 58, 0.4)', wide - 22, 3, 20, 7)
      box(brush, PLUM, wide - 20, 6, 15, 1)
    }
  })
}

/** A chest for plans, 46 wide by `16 + rows * 6`: twelve wide shallow drawers are 2 by 6. Without pulls there are only screw holes. Papers on top. */
export function paintPlanChest({ tone = 'chestnut', rows = 6, hasPulls = true, papers = true }: { tone?: Tone, rows?: number, hasPulls?: boolean, papers?: boolean } = {}) {
  const tall = 16 + rows * 6
  return picture(46, tall, (brush) => {
    const wood = tones(tone)
    shade(brush, 1, tall - 4, 44, 4)
    outlined(brush, wood.main, 0, 3, 46, tall - 5)
    box(brush, wood.light, 1, 4, 44, 6)
    box(brush, wood.shade, 1, 10, 44, 1)
    for (let row = 0; row < rows; row++) {
      for (const drawer of [2, 24]) {
        const y = 11 + row * 6
        box(brush, wood.shade, drawer, y, 20, 5)
        box(brush, wood.light, drawer, y, 20, 1)
        box(brush, CREAM, drawer + 2, y + 2, 4, 2)
        if (hasPulls) {
          box(brush, PLUM, drawer + 8, y + 2, 7, 2)
          box(brush, CORAL, drawer + 8, y + 1, 7, 2)
        }
        else {
          box(brush, PLUM, drawer + 9, y + 2, 1, 1)
          box(brush, PLUM, drawer + 13, y + 2, 1, 1)
        }
      }
    }
    if (papers) {
      outlined(brush, '#D3E2F4', 5, 1, 21, 8)
      box(brush, '#6F8FD0', 8, 3, 6, 4)
      box(brush, '#D3E2F4', 9, 4, 4, 2)
      box(brush, '#6F8FD0', 17, 4, 6, 1)
      outlined(brush, CREAM, 30, 0, 12, 4)
      outlined(brush, '#F7D9A8', 28, 3, 13, 4)
    }
  })
}

/** A machine under a sheet, as in the works before you buy the bay. 44 by 42 unless you say. */
export function paintDustSheet({ wide = 44, tall = 42 }: { wide?: number, tall?: number } = {}) {
  return picture(wide, tall, (brush) => {
    shade(brush, 0, tall - 3, wide, 3)
    outlined(brush, '#BFB6D8', 4, 0, wide - 10, 10)
    box(brush, '#D9D1EC', 5, 1, wide - 16, 3)
    outlined(brush, '#BFB6D8', 0, 4, wide, tall - 5)
    box(brush, '#BFB6D8', 5, 3, wide - 12, 3)
    box(brush, '#D9D1EC', 5, 1, 7, 6)
    for (let fold = 4; fold < wide - 3; fold += 8)
      box(brush, '#9FA0BC', fold, 7 + Math.floor(scatter(fold, wide) * 6), 1, tall)
    box(brush, '#9FA0BC', 1, tall - 5, wide - 2, 3)
    brush.clearRect(0, tall - 1, wide, 1)
    shade(brush, 0, tall - 1, wide, 1)
    box(brush, PLUM, 1, tall - 2, wide - 2, 1)
  })
}

/** A row of lockers, 14 for each by 48, one of them not quite shut. */
export function paintLockers({ doors = 3, tone = 'blue' }: { doors?: number, tone?: Tone } = {}) {
  const wide = doors * 14 + 2
  return picture(wide, 48, (brush) => {
    const paint = tones(tone)
    shade(brush, 1, 44, wide - 2, 4)
    outlined(brush, paint.shade, 0, 0, wide, 46)
    box(brush, paint.light, 1, 1, wide - 2, 2)
    for (let door = 0; door < doors; door++) {
      const x = 1 + door * 14
      panel(brush, paint, x, 3, 14, 39)
      box(brush, paint.light, x + 1, 4, 1, 37)
      for (const slit of [7, 9, 11])
        box(brush, paint.dark, x + 4, slit, 6, 1)
      box(brush, STEEL.light, x + 10, 21, 2, 4)
      box(brush, CREAM, x + 4, 15, 5, 2)
      if (door === 1)
        box(brush, PLUM, x, 4, 2, 37)
    }
  })
}

/** Dials, switches and a big handle, on the wall: 26 by 30. `isOn` lights the lamps. Painted on. */
export function switchboard(brush: Brush, x: number, y: number, { isOn = false }: { isOn?: boolean } = {}) {
  cast(brush, IRON, x, y, 26, 30)
  for (const dial of [2, 13]) {
    roundThing(brush, CREAM, x + dial, y + 3, 11, 11)
    line(brush, CORAL, x + dial + 5, y + 8, x + dial + (isOn ? 7 : 3), y + 6)
  }
  for (let lamp = 0; lamp < 4; lamp++)
    box(brush, isOn ? ['#5BE0A0', '#5BE0A0', YELLOW, '#5BE0A0'][lamp]! : IRON.dark, x + 4 + lamp * 5, y + 16, 3, 2)
  box(brush, PLUM, x + 5, y + 20, 5, 7)
  box(brush, CORAL, x + 6, y + (isOn ? 20 : 24), 3, 3)
  for (const wire of [15, 18, 21])
    box(brush, STEEL.shade, x + wire, y + 20, 1, 7)
}

/** Pipes along a wall with a valve now and then, any width by 8. Painted on. */
export function pipes(brush: Brush, x: number, y: number, wide: number, { tone = 'brass' }: { tone?: Tone } = {}) {
  const metal = tones(tone)
  box(brush, PLUM, x, y, wide, 6)
  box(brush, metal.main, x, y + 1, wide, 4)
  box(brush, metal.light, x, y + 1, wide, 1)
  box(brush, metal.shade, x, y + 4, wide, 1)
  for (let joint = 10; joint < wide - 6; joint += 34) {
    outlined(brush, metal.main, x + joint, y - 1, 5, 8)
    box(brush, metal.light, x + joint + 1, y, 1, 6)
    if (joint % 68 === 10 && joint + 20 < wide) {
      roundThing(brush, CORAL, x + joint + 14, y - 2, 9, 9)
      box(brush, metal.main, x + joint + 17, y + 1, 3, 3)
    }
  }
}

/** An oil drum, 16 by 24. */
export function paintDrum({ tone = 'blue' }: { tone?: Tone } = {}) {
  return picture(16, 24, (brush) => {
    const { light, main, shade: dark } = tones(tone)
    shade(brush, 0, 20, 16, 4)
    outlined(brush, main, 0, 3, 16, 20)
    box(brush, light, 2, 4, 2, 18)
    box(brush, dark, 11, 4, 3, 18)
    for (const hoop of [9, 16])
      box(brush, dark, 1, hoop, 14, 1)
    roundThing(brush, main, 0, 0, 16, 7)
    oval(brush, dark, 2, 1, 12, 4)
    box(brush, PLUM, 10, 2, 2, 1)
  })
}

/** A trolley for parcels, 34 by 26, with a handle at the right. */
export function paintTrolley() {
  return picture(34, 26, (brush) => {
    shade(brush, 1, 23, 30, 3)
    for (const wheel of [3, 22])
      roundThing(brush, '#3A3458', wheel, 18, 7, 7)
    box(brush, PLUM, 29, 0, 3, 18)
    box(brush, CORAL, 30, 1, 1, 16)
    box(brush, PLUM, 26, 0, 6, 3)
    box(brush, CORAL, 27, 1, 4, 1)
    outlined(brush, tones('honey').main, 0, 11, 32, 9)
    box(brush, tones('honey').light, 1, 12, 30, 3)
    box(brush, tones('honey').shade, 1, 17, 30, 2)
  })
}

/** The ticket machine from the station, 22 by 42. `words` go on its screen, three letters at most. */
export function paintTicketMachine({ tone = 'wine', isWorking = false, words = '' }: { tone?: Tone, isWorking?: boolean, words?: string } = {}) {
  return picture(22, 42, (brush) => {
    shade(brush, 0, 38, 22, 4)
    outlined(brush, '#C23C57', 0, 0, 22, 41)
    if (tone !== 'wine')
      box(brush, tones(tone).main, 1, 1, 20, 39)
    box(brush, 'rgba(255, 255, 255, 0.25)', 1, 1, 20, 2)
    box(brush, 'rgba(32, 18, 58, 0.2)', 18, 3, 3, 37)
    box(brush, PLUM, 4, 6, 14, 12)
    box(brush, isWorking ? '#5BE0A0' : '#FFCE71', 6, 8, 10, 3)
    if (words && isWorking)
      writeMiddle(brush, words, 4, 12, 14, '#5BE0A0')
    box(brush, '#FFE0B3', 6, 23, 10, 3)
    box(brush, PLUM, 5, 31, 12, 6)
    if (isWorking)
      box(brush, '#FFE0B3', 8, 33, 6, 3)
  })
}

/** Ida's telescope on its stand, 76 by 92, looking up to the right. Without the knob there is only the shaft. */
export function paintTelescope({ hasKnob = true }: { hasKnob?: boolean } = {}) {
  return picture(76, 92, (brush) => {
    const brass = tones('brass')
    brush.translate(0, 14)
    shade(brush, 12, 72, 44, 6)
    // The stand: a pillar on three feet.
    outlined(brush, IRON.shade, 10, 68, 44, 8)
    box(brush, IRON.main, 11, 69, 42, 2)
    cast(brush, IRON, 24, 42, 16, 28)
    cast(brush, IRON, 19, 36, 26, 9)
    // The tube, a slice at a time, thicker towards the sky.
    const slice = (along: number, wide: number, colours: readonly [string, string, string]) => {
      const x = 4 + along
      const y = 60 - along * 0.9
      box(brush, PLUM, x, Math.round(y - wide / 2) - 1, 1, wide + 2)
      box(brush, colours[0], x, Math.round(y - wide / 2), 1, 2)
      box(brush, colours[1], x, Math.round(y - wide / 2) + 2, 1, wide - 5)
      box(brush, colours[2], x, Math.round(y - wide / 2) + wide - 3, 1, 3)
    }
    for (let along = 0; along < 64; along++) {
      const isBand = along < 3 || (along > 13 && along < 17) || (along > 38 && along < 42)
      slice(along, along < 14 ? 9 : along < 40 ? 15 : 19, isBand ? ['#F0EAFA', '#BFB6D8', '#8B83B0'] : [brass.light, brass.main, brass.shade])
    }
    for (let along = 64; along < 68; along++)
      slice(along, 23, ['#7D74A8', '#5A5280', '#3A3458'])
    box(brush, PLUM, 72, -14, 1, 25)
    box(brush, '#A9D6E8', 71, -11, 1, 19)
    // The eyepiece, and the knob that sharpens the rings.
    outlined(brush, IRON.main, 0, 58, 8, 7)
    box(brush, STEEL.main, 17, 54, 2, 8)
    if (hasKnob) {
      roundThing(brush, CORAL, 13, 58, 9, 8)
      box(brush, '#F78E7C', 15, 59, 3, 1)
    }
    roundThing(brush, brass.main, 28, 36, 9, 9)
    box(brush, PLUM, 32, 40, 1, 1)
  })
}
