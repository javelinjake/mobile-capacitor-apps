import { grass, sand } from '../kit/ground'
import { steps } from '../kit/roads'
import { paintSignpost } from '../kit/street-things'
import { box, picture, PLUM, scatter, shade } from '../paint'

/** How you can tell there is a beach, from the two places that go down to it. */

/** One word, in white on green, so it is not taken for the railings behind it. */
export const paintBeachSign = (way: 'left' | 'right') => paintSignpost([{ words: 'Beach', way, colour: '#2B8C7E' }])

/** Somebody else’s feet, going off along the sand: 96 by 10. There is somewhere to go, then. */
export function paintFootprints() {
  return picture(96, 12, (brush) => {
    for (let step = 0; step < 9; step++) {
      const x = 2 + step * 10 + Math.round(scatter(step, 1, 221) * 2)
      const y = 3 + (step % 2) * 4 + Math.round(Math.sin(step / 2))
      box(brush, '#E2C684', x, y, 4, 2)
      box(brush, '#E6CC8C', x + 4, y, 1, 2)
    }
  })
}

/** A gap in the wall below the harbour road, with timber steps and then sand: 40 by 96. The left four and the right four are its posts. */
export function paintWayDown() {
  return picture(40, 96, (brush) => {
    grass(brush, 0, 16, 40, 80)
    for (let y = 40; y < 96; y += 2) {
      const lean = Math.round(3 * Math.sin(y / 13))
      box(brush, '#5FA952', 5 + lean, y, 30, 2)
      brush.save()
      brush.beginPath()
      brush.rect(6 + lean, y, 28, 2)
      brush.clip()
      sand(brush, 0, 36, 40, 60)
      brush.restore()
    }
    steps(brush, 4, 0, 32, 40, 'timber')
    for (const x of [0, 36]) {
      shade(brush, x + 1, 38, 6, 3)
      box(brush, PLUM, x, 0, 4, 40)
      box(brush, '#9C6242', x + 1, 1, 2, 38)
      box(brush, '#CA9363', x + 1, 1, 2, 2)
    }
  })
}
