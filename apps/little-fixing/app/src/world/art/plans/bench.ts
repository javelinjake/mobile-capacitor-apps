import { PLASTICS, tones } from '../kit/colours'
import { box, outlined, picture, shade } from '../paint'
import { paintVisitorSitting } from '../people'
import { pegsRound, pile } from './pegs'

/** The bench that faces the sea, 36 wide by 34 with room for somebody on it. Its feet are where the pegs were. `taken/3` has one of the six from the crowd on it. */
const [LIGHT, MAIN] = PLASTICS.PETG
const IRON = tones('navy')

export function paintSeaBench(look: string) {
  const [stage, who] = look.split('/')
  return picture(38, 34, (brush) => {
    if (stage === 'pegs') {
      pegsRound(brush, 0, 10, 36, 12)
      return
    }
    const isHalf = stage === 'half'
    shade(brush, 1, 30, 36, 4)
    for (const leg of isHalf ? [3] : [3, 28])
      outlined(brush, IRON.main, leg, 14, 5, 19)
    // The slats of the back, then the seat.
    const wide = isHalf ? 19 : 36
    for (const slat of [10, 15]) {
      outlined(brush, MAIN, 0, slat, wide, 6)
      box(brush, LIGHT, 1, slat + 1, wide - 2, 1)
    }
    outlined(brush, LIGHT, 0, 21, wide, 6)
    box(brush, MAIN, 1, 24, wide - 2, 1)
    if (isHalf) {
      pile(brush, 19, 23, PLASTICS.PETG)
      return
    }
    for (const end of [0, 32])
      outlined(brush, IRON.main, end, 17, 4, 12)
    if (stage === 'taken') {
      const sitter = paintVisitorSitting(Number(who)).stand
      brush.drawImage(sitter, 18, 30 - sitter.height)
    }
  })
}
