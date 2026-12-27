import { PLASTICS } from '../kit/colours'
import { box, outlined, picture, shade } from '../paint'
import { paintVisitor } from '../people'
import { pegsRound } from './pegs'

/** The roof over the last bus stop, 56 by 50. The stop itself stands under the right of it. `done/3` has one of the six from the crowd under it. */
const [LIGHT, MAIN] = PLASTICS.ASA
export const STOP_ROOF = { wide: 58, tall: 50 }

export function paintStopRoof(look: string) {
  const [stage, who] = look.split('/')
  return picture(STOP_ROOF.wide, STOP_ROOF.tall, (brush) => {
    if (stage === 'pegs') {
      pegsRound(brush, 0, 26, 54, 12)
      return
    }
    const wide = stage === 'half' ? 30 : 56
    shade(brush, 2, 46, wide, 4)
    for (const post of stage === 'half' ? [3, 24] : [3, 49])
      outlined(brush, '#D9CFC0', post, 9, 4, 39)
    if (stage === 'done') {
      // A pane at the back to keep the wind off, and something to lean on.
      box(brush, 'rgba(216, 243, 248, 0.4)', 7, 14, 42, 18)
      outlined(brush, LIGHT, 5, 31, 46, 4)
    }
    if (who) {
      const person = paintVisitor(Number(who)).down.stand
      shade(brush, 11, 45, 14, 3)
      brush.drawImage(person, 10, 47 - person.height)
    }
    outlined(brush, MAIN, 0, 2, wide, 9)
    box(brush, LIGHT, 1, 3, wide - 2, 2)
    for (let rib = 6; rib < wide - 3; rib += 8)
      box(brush, '#33456E', rib, 5, 1, 5)
    if (stage === 'done')
      outlined(brush, '#FFF3DC', 20, 0, 16, 5)
  })
}
