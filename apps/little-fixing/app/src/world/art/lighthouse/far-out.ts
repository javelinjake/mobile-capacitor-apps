import { oval } from '../kit/shapes'
import { box, picture, scatter } from '../paint'

/** What you see over the top of the wheel, at night: the sea, a rock a long way out, and the light on it. */

const SKY = ['#0D0F33', '#12153F', '#181C4D', '#1F255B']
const SEA = ['#141A4A', '#10143F', '#0C0F33']

/** Where the horizon and the lamp are in a picture this big. The wheel is held up in front of the bottom of it. */
export function planFarOut(width: number, height: number) {
  const horizon = Math.round(height * 0.33)
  return { x: Math.round(width / 2), horizon, lamp: horizon - 19 }
}

export function paintFarOut(width: number, height: number) {
  const { x, horizon, lamp } = planFarOut(width, height)
  return picture(width, height, (brush) => {
    SKY.forEach((colour, band) => box(brush, colour, 0, Math.floor(horizon * band / SKY.length), width, Math.ceil(horizon / SKY.length) + 1))
    for (let star = 0; star < width / 3; star++) {
      const [across, down] = [Math.floor(scatter(star, 1, 851) * width), Math.floor(scatter(star, 2, 851) * (horizon - 6))]
      if (Math.hypot(across - x, down - lamp) > 15)
        box(brush, scatter(star, 3, 851) < 0.25 ? '#FFF3C4' : '#7F88C8', across, down, 1, 1)
    }
    SEA.forEach((colour, band) => box(brush, colour, 0, horizon + band * 14, width, height))
    for (let wave = 0; wave < width / 1.5; wave++) {
      const down = scatter(wave, 5, 851) ** 1.5 * (height - horizon - 4)
      box(brush, '#263074', Math.floor(scatter(wave, 4, 851) * width), horizon + 3 + Math.floor(down), 3 + Math.floor(down / 12), 1)
    }
    // The Skerry. Nobody would call it an island if they had seen another one.
    for (const [half, up] of [[17, 1], [14, 2], [9, 3], [5, 4]] as const)
      box(brush, '#090B26', x - half - 1, horizon - up, half * 2 + 3, up + 1)
    box(brush, '#2A3280', x - 2, lamp + 3, 5, horizon - lamp - 6)
    box(brush, '#3B459C', x - 2, lamp + 3, 1, horizon - lamp - 6)
    box(brush, '#5F2C48', x - 2, lamp + 8, 5, 3)
    box(brush, '#090B26', x - 3, lamp + 2, 7, 1)
    box(brush, '#090B26', x - 2, lamp - 3, 5, 1)
    box(brush, '#33396F', x - 1, lamp - 2, 3, 4)
  })
}

export const SHINE = { wide: 61, up: 30 }
/** The light on, over the top of that. The lamp is in the middle of it, and `far` is how far down the sea is. */
export function paintShine(far: number, tall: number) {
  const middle = Math.floor(SHINE.wide / 2)
  return picture(SHINE.wide, SHINE.up + tall, (brush) => {
    for (const [reach, strength] of [[29, 0.07], [19, 0.11], [11, 0.2], [6, 0.4]] as const)
      oval(brush, `rgba(255, 226, 140, ${strength})`, middle - reach, SHINE.up - reach, reach * 2 + 1, reach * 2 + 1)
    box(brush, '#FFE08A', middle - 2, SHINE.up - 2, 5, 4)
    box(brush, '#FFFFFF', middle - 1, SHINE.up - 1, 3, 2)
    for (let down = 2; far + down < tall; down += 3) {
      const wide = 3 + Math.floor(scatter(down, 1, 861) * (3 + down / 5))
      box(brush, `rgba(255, 224, 138, ${Math.max(0.12, 0.7 - down / 90)})`, middle - Math.floor(wide / 2) + down % 2, SHINE.up + far + down, wide, 1)
    }
  })
}
