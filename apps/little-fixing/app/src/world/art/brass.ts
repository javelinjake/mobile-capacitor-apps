import { INK } from './icons/ink'
import { box, picture, stamp } from './paint'

/** The brass hook a neat job earns, and the sparks that come off it. */

const HOOK = [
  '..KKKKK..',
  '.KAAYYyK.',
  '.KAKYKyK.',
  '.KAYYYyK.',
  '..KAYyK..',
  '...KYK...',
  '...KYK...',
  '...KYK.KK',
  'KK.KYKKYK',
  'KAKKYKKyK',
  '.KAYYYyK.',
  '..KyyyK..',
  '...KKK...',
]
const GLEAM: readonly (readonly [number, number])[] = [[6, 0], [6, 1], [5, 1], [6, 2], [7, 1], [6, 3], [4, 1], [8, 1]]

/** `turn` is how much of its width you can see, as it goes round: 1 is all of it. */
export function paintHook(turn: number, isGleaming: boolean): HTMLCanvasElement {
  const whole = picture(HOOK[0]!.length, HOOK.length, (brush) => {
    stamp(brush, HOOK, INK)
    if (isGleaming) {
      for (const [x, y] of GLEAM)
        box(brush, INK.X!, x, y, 1, 1)
    }
  })
  const wide = Math.max(1, Math.round(whole.width * Math.abs(turn)))
  return wide === whole.width ? whole : picture(whole.width, whole.height, brush => brush.drawImage(whole, Math.round((whole.width - wide) / 2), 0, wide, whole.height))
}

export function paintSpark(size: 0 | 1 | 2): HTMLCanvasElement {
  return picture(7, 7, (brush) => {
    // A plum edge, so that brass shows on a pale wall.
    for (let reach = size + 1; reach >= 0; reach--) {
      const [long, colour] = reach === size + 1 ? [reach, INK.K!] : [reach, reach === 0 ? INK.X! : INK.H!]
      box(brush, colour, 3 - long, 3, long * 2 + 1, 1)
      box(brush, colour, 3, 3 - long, 1, long * 2 + 1)
    }
  })
}
