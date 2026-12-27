import { PLASTICS } from '../kit/colours'
import { box, outlined, picture, shade } from '../paint'
import { pegsRound } from './pegs'

/** The roof over the last bus stop, 56 by 50. The stop itself stands under the right of it. */
const [LIGHT, MAIN] = PLASTICS.ASA
export const STOP_ROOF = { wide: 58, tall: 50 }

export function paintStopRoof(look: 'pegs' | 'half' | 'done') {
  return picture(STOP_ROOF.wide, STOP_ROOF.tall, (brush) => {
    if (look === 'pegs') {
      pegsRound(brush, 0, 26, 54, 12)
      return
    }
    const wide = look === 'half' ? 30 : 56
    shade(brush, 2, 46, wide, 4)
    for (const post of look === 'half' ? [3, 24] : [3, 49])
      outlined(brush, '#D9CFC0', post, 9, 4, 39)
    if (look === 'done') {
      // A pane at the back to keep the wind off, and something to lean on.
      box(brush, 'rgba(216, 243, 248, 0.4)', 7, 14, 42, 18)
      outlined(brush, LIGHT, 5, 31, 46, 4)
    }
    outlined(brush, MAIN, 0, 2, wide, 9)
    box(brush, LIGHT, 1, 3, wide - 2, 2)
    for (let rib = 6; rib < wide - 3; rib += 8)
      box(brush, '#33456E', rib, 5, 1, 5)
    if (look === 'done')
      outlined(brush, '#FFF3DC', 20, 0, 16, 5)
  })
}
