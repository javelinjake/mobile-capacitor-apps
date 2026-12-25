import type { Brush } from '../paint'
import { line } from '../kit/shapes'
import { enamelSign } from '../kit/signs'
import { box, outlined, picture, PLUM, shade } from '../paint'

/** LITTLE FIXING on two posts, 74 by 62, for anybody asleep on a train. */
export function paintNameboard() {
  return picture(74, 62, (brush) => {
    shade(brush, 4, 58, 66, 4)
    for (const post of [7, 62]) {
      outlined(brush, '#2B8C7E', post, 0, 5, 60)
      box(brush, '#48BDAA', post + 1, 1, 1, 58)
      box(brush, '#FFF3DC', post, 0, 5, 2)
    }
    enamelSign(brush, 0, 6, 'Little Fixing', 74)
  })
}

const FACE = { size: 41, middle: 20 }

/** One hand of the station clock, on nothing, the size of the clock. `turn` is how far round it is, from 0 to 1. */
export function paintHand(turn: number, isHour: boolean) {
  return picture(FACE.size, FACE.size, (brush) => {
    const angle = turn * Math.PI * 2
    const reach = isHour ? 8.5 : 14
    const [x, y] = [FACE.middle + Math.round(Math.sin(angle) * reach), FACE.middle - Math.round(Math.cos(angle) * reach)]
    line(brush, isHour ? PLUM : '#B23F3A', FACE.middle, FACE.middle, x, y, 2)
    if (!isHour)
      pin(brush)
  })
}

function pin(brush: Brush) {
  box(brush, PLUM, FACE.middle - 1, FACE.middle - 1, 4, 4)
  box(brush, '#F2B53A', FACE.middle, FACE.middle, 2, 2)
}
