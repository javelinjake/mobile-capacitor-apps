import type { Brush } from '../../paint'
import { snowNow } from '../../kit/months'
import { line, roundThing, stones } from '../../kit/shapes'
import { box, CREAM, outlined, picture, PLUM, scatter, shade, YELLOW } from '../../paint'

/** The big wheel on the end of the mill, the sluice that lets the water on to it, and the flag on the roof. */

const PADDLES = 12
/** The ones that have rotted off. There is a duck in one of the gaps. */
const GONE = [1, 2, 5, 9]
/** From one frame to the next it goes a fifth of the way to the next paddle, so five of them go round for ever. */
export const WHEEL_FRAMES = 5
export const WHEEL_SIZE = 76
const MIDDLE = WHEEL_SIZE / 2

/** `gaps`, `still` or `going`, and how far round it is: 76 square, down to the ground. */
export function paintWheel(look: string) {
  const [state, frame] = look.split('/')
  const turned = Number(frame) / WHEEL_FRAMES * Math.PI * 2 / PADDLES
  return picture(WHEEL_SIZE + 4, WHEEL_SIZE + 1, (brush) => {
    pit(brush, state === 'going' ? Number(frame) : null)
    for (let paddle = 0; paddle < PADDLES; paddle++) {
      if (state === 'gaps' && GONE.includes(paddle))
        continue
      // New ones are orange, because that is what there was on the shelf.
      paddleAt(brush, paddle / PADDLES * Math.PI * 2 + turned, state !== 'gaps' && GONE.includes(paddle))
    }
    ring(brush, 28, 5, '#8A5A3C', '#B87A52')
    ring(brush, 17, 3, '#7A4A33', '#A2683A')
    for (let spoke = 0; spoke < 6; spoke++) {
      const angle = spoke / 6 * Math.PI * 2 + turned
      const [across, down] = [Math.cos(angle), Math.sin(angle)]
      line(brush, PLUM, MIDDLE + across * 5 - 1, MIDDLE + down * 5 - 1, MIDDLE + across * 27 - 1, MIDDLE + down * 27 - 1, 4)
      line(brush, '#A2683A', MIDDLE + across * 5, MIDDLE + down * 5, MIDDLE + across * 27, MIDDLE + down * 27, 2)
    }
    roundThing(brush, '#5A5280', MIDDLE - 6, MIDDLE - 6, 13, 13)
    roundThing(brush, '#98A1B3', MIDDLE - 3, MIDDLE - 3, 7, 7)
    if (state === 'gaps') {
      moss(brush)
      duck(brush, MIDDLE - 24, MIDDLE - 30)
    }
    if (state === 'going')
      falling(brush, Number(frame))
    else if (snowNow() === 2)
      icicles(brush)
  })
}

/** Stone round the bottom of it, with water in. The wheel goes down behind the front of this. */
function pit(brush: Brush, frame: number | null) {
  outlined(brush, '#5A5280', 4, WHEEL_SIZE - 20, WHEEL_SIZE - 6, 21)
  box(brush, '#35797F', 5, WHEEL_SIZE - 12, WHEEL_SIZE - 8, 12)
  for (let drop = 0; drop < 7; drop++)
    box(brush, frame === null ? '#55A5A2' : '#CDEDE0', 8 + (drop * 11 + (frame ?? 0) * 5) % 58, WHEEL_SIZE - 10 + drop % 3 * 3, frame === null ? 5 : 8, 1)
}

function ring(brush: Brush, out: number, thick: number, colour: string, light: string) {
  for (const [far, tone, wide] of [[out + 1, PLUM, thick + 2], [out, colour, thick]] as const) {
    for (let step = 0; step < 260; step++) {
      const angle = step / 260 * Math.PI * 2
      const [across, down] = [Math.cos(angle), Math.sin(angle)]
      for (let deep = 0; deep < wide; deep++)
        box(brush, tone !== PLUM && deep === 0 && across + down < -0.2 ? light : tone, Math.round(MIDDLE + across * (far - deep)), Math.round(MIDDLE + down * (far - deep)), 1, 1)
    }
  }
}

/** One paddle, across the rim: a board a tile long, end on. */
function paddleAt(brush: Brush, angle: number, isNew: boolean) {
  const [across, down] = [Math.cos(angle), Math.sin(angle)]
  const [from, to] = [23, 35]
  line(brush, PLUM, MIDDLE + across * from - 2, MIDDLE + down * from - 2, MIDDLE + across * (to + 1) - 2, MIDDLE + down * (to + 1) - 2, 6)
  line(brush, isNew ? '#E8641C' : '#9C6242', MIDDLE + across * from - 1, MIDDLE + down * from - 1, MIDDLE + across * to - 1, MIDDLE + down * to - 1, 4)
  line(brush, isNew ? '#FFA765' : '#C99A5B', MIDDLE + across * from - 1, MIDDLE + down * from - 1, MIDDLE + across * to - 1, MIDDLE + down * to - 1, 1)
}

function moss(brush: Brush) {
  for (let tuft = 0; tuft < 16; tuft++) {
    const angle = Math.PI + scatter(tuft, 1, 495) * Math.PI
    const [x, y] = [Math.round(MIDDLE + Math.cos(angle) * 28), Math.round(MIDDLE + Math.sin(angle) * 28)]
    box(brush, '#5B9A3F', x - 1, y - 1, 4, 2)
    box(brush, '#7FBB55', x, y - 1, 2, 1)
    if (tuft % 3 === 0)
      box(brush, '#5B9A3F', x, y + 1, 1, 4 + tuft % 4)
  }
}

/** She has been there since the spring. */
function duck(brush: Brush, x: number, y: number) {
  roundThing(brush, '#A9703E', x, y + 5, 14, 9)
  box(brush, '#8A5A3C', x + 3, y + 8, 7, 3)
  roundThing(brush, '#A9703E', x + 8, y, 8, 8)
  box(brush, PLUM, x + 12, y + 3, 1, 1)
  outlined(brush, YELLOW, x + 14, y + 3, 4, 3)
}

/** Off the end of the trough, over the top of the wheel, and down the near side of it. */
function falling(brush: Brush, frame: number) {
  for (let step = 0; step < 150; step++) {
    const angle = -Math.PI * 0.48 - step / 150 * Math.PI * 0.62
    for (let deep = 0; deep < 6; deep++) {
      const roll = (step + deep * 11 - frame * 8 + 400) % 40
      if (roll > 31)
        continue
      const far = 33 + deep
      box(brush, roll < 8 ? '#FFFFFF' : roll < 18 ? '#CDEDE0' : '#8FCFD0', Math.round(MIDDLE + Math.cos(angle) * far), Math.max(0, Math.round(MIDDLE + Math.sin(angle) * far)), 2, 2)
    }
  }
  for (let strand = 0; strand < 7; strand++) {
    for (let y = 48; y < WHEEL_SIZE - 6; y++) {
      const roll = (y + strand * 7 - frame * 4 + 400) % 20
      if (roll < 15)
        box(brush, roll < 4 ? '#FFFFFF' : roll < 9 ? '#CDEDE0' : '#8FCFD0', strand, y, 1, 1)
    }
  }
  for (let splash = 0; splash < 7; splash++)
    box(brush, '#FFFFFF', (splash * 9 + frame * 7) % 40, WHEEL_SIZE - 9 - (splash + frame) % 5 * 2, 2, 2)
}

/** The trough that brings the water over, 56 by 60, on two legs in the pond. */
export function trough(brush: Brush, x: number, y: number) {
  for (const leg of [6, 26]) {
    outlined(brush, '#7A4A33', x + leg, y + 6, 4, 46)
    box(brush, '#9C6242', x + leg + 1, y + 7, 1, 44)
  }
  line(brush, '#7A4A33', x + 8, y + 26, x + 27, y + 10, 2)
  outlined(brush, '#8A5A3C', x, y, 54, 8)
  box(brush, '#B87A52', x + 1, y + 1, 52, 1)
  box(brush, '#3E8C8E', x + 2, y - 1, 50, 2)
  for (const strap of [12, 34])
    box(brush, '#98A1B3', x + strap, y, 3, 8)
}

function icicles(brush: Brush) {
  for (let drip = 0; drip < 9; drip++) {
    const x = MIDDLE - 22 + drip * 5
    box(brush, '#D3EEF6', x, MIDDLE - 14 + Math.abs(drip - 4), 2, 5 + drip % 3 * 3)
    box(brush, '#FFFFFF', x, MIDDLE - 14 + Math.abs(drip - 4), 1, 4)
  }
}

/** The low wall in front of the pit, 74 by 16, so the wheel is in it and not on it. */
export function paintPitWall() {
  return picture(74, 16, (brush) => {
    outlined(brush, '#978DA0', 0, 0, 74, 15)
    stones(brush, 1, 4, 72, 10, { width: 12, height: 5 }, { gap: '#978DA0', faces: ['#B9AFBC', '#C4BBC7', '#A9A0B0'], light: '#D3CBD5' }, 497)
    box(brush, '#E2DBE4', 1, 1, 72, 3)
    shade(brush, 0, 14, 74, 2, 0.3)
  })
}

/** A gate in a frame at the end of the pond, 24 by 44, and a trough from it to the top of the wheel. `spoon`, `handle` or `open`. */
export function paintSluice(look: string) {
  return picture(26, 62, (brush) => {
    shade(brush, 0, 58, 24, 4)
    for (const post of [1, 18])
      outlined(brush, '#7A4A33', post, 16, 5, 44)
    outlined(brush, '#8A5A3C', 0, 14, 24, 6)
    box(brush, '#B87A52', 1, 15, 22, 1)
    // The gate itself, up or down between the posts, and the toothed bar that lifts it.
    const up = look === 'open' ? 12 : 0
    outlined(brush, '#98A1B3', 6, 40 - up, 12, 19)
    box(brush, '#C9CED8', 7, 41 - up, 10, 1)
    for (const rivet of [44, 53])
      box(brush, '#6B748A', 8, rivet - up, 8, 1)
    if (look === 'open')
      box(brush, '#8FCFD0', 6, 48, 12, 11)
    box(brush, PLUM, 10, 6 - up / 3, 4, 34)
    for (let tooth = 0; tooth < 8; tooth++)
      box(brush, '#C9CED8', 11, 8 - up / 3 + tooth * 4, 2, 2)
    if (look === 'spoon') {
      // A wooden spoon, tied on with string.
      line(brush, PLUM, 13, 23, 23, 16, 4)
      line(brush, '#D6995E', 14, 24, 23, 17, 2)
      roundThing(brush, '#D6995E', 19, 9, 7, 9)
      box(brush, CREAM, 12, 23, 4, 2)
    }
    else {
      roundThing(brush, '#E8604E', 7, 20, 12, 12)
      box(brush, '#F78E7C', 9, 22, 4, 2)
      roundThing(brush, '#33456E', 11, 24, 4, 4)
      line(brush, PLUM, 17, 24, 23, 20, 3)
      outlined(brush, YELLOW, 21, 16, 5, 6)
    }
  })
}

/** Up the front of the mill to a pole on the roof, 44 by 150. Bare, or with the flag that says it, in two frames. */
export function paintFlag(look: string) {
  const [state, frame] = look.split('/')
  return picture(46, 158, (brush) => {
    const pole = 6
    // The pole stands on the gutter, and the line comes all the way down to where you can reach.
    outlined(brush, '#FFF3DC', pole, 4, 4, 52)
    roundThing(brush, '#E9B13F', pole - 1, 0, 6, 6)
    line(brush, PLUM, pole + 6, 6, pole + 6, 146)
    line(brush, '#F6E7C8', pole + 7, 6, pole + 7, 146)
    // A cleat, with the end of the line round it.
    outlined(brush, '#98A1B3', pole + 3, 144, 9, 4)
    box(brush, '#F6E7C8', pole + 5, 141, 4, 9)
    if (state === 'bare') {
      // Two loops, with nothing to do.
      for (const y of [120, 129]) {
        roundThing(brush, '#F6E7C8', pole + 8, y, 6, 6)
        box(brush, '#B9A98F', pole + 10, y + 2, 2, 2)
      }
      return
    }
    for (const clip of [10, 32])
      outlined(brush, '#4B6BE0', pole + 3, clip, 6, 5)
    flag(brush, pole + 8, 9, Number(frame))
  })
}

/** A gate, half open. Or half shut. */
function flag(brush: Brush, x: number, y: number, frame: number) {
  const cloth = picture(31, 28, (own) => {
    box(own, '#2B9C8F', 0, 0, 31, 28)
    box(own, '#48BDAA', 0, 0, 31, 2)
    box(own, YELLOW, 0, 23, 31, 5)
    for (const post of [5, 22])
      box(own, CREAM, post, 6, 3, 17)
    for (const [step, bar] of [9, 13, 17].entries())
      line(own, CREAM, 8, bar, 18, bar + 3 - step % 2, 2)
    line(own, CREAM, 8, 19, 18, 10, 1)
  })
  for (let column = 0; column < 31; column++) {
    const dip = Math.round(Math.sin(column / 5 + frame * Math.PI / 2) * 1.6 * Math.min(1, column / 8))
    box(brush, PLUM, x + column, y + dip - 1, 1, 30)
    brush.drawImage(cloth, column, 0, 1, 28, x + column, y + dip, 1, 28)
  }
  box(brush, PLUM, x + 31, y + Math.round(Math.sin(31 / 5 + frame * Math.PI / 2) * 1.6), 1, 28)
}
