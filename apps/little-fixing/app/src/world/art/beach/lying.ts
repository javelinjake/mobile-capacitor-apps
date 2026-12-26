import { icon, ICON_SIZE } from '../icons'
import { oval } from '../kit/shapes'
import { box, picture, shade } from '../paint'

/** What the tide has left, lying where it left it. */

/** How much of a find is still in the sand. */
const BURIED = 4

/** How far apart two of a thing are. They come in twos on the sandbank. */
const TWO = { x: 6, y: 4 }

/** A bit lies on the sand, or a pair of them does. */
export function paintBit(id: string, isPair: boolean) {
  const more = isPair ? TWO : { x: 0, y: 0 }
  return picture(ICON_SIZE + 4 + more.x, ICON_SIZE + 1 + more.y, (brush) => {
    shade(brush, 2, ICON_SIZE - 3 + more.y, ICON_SIZE + 1 + more.x, 3, 0.18)
    if (isPair)
      brush.drawImage(icon(id), 2 + TWO.x, 0)
    brush.drawImage(icon(id), 2, more.y)
  })
}

/** A find is stuck in the sand, so all you can see is that there is more of it. */
export function paintFind(id: string) {
  const tall = ICON_SIZE - BURIED + 3
  return picture(ICON_SIZE + 4, tall, (brush) => {
    shade(brush, 2, tall - 4, ICON_SIZE + 1, 3, 0.18)
    brush.drawImage(icon(id), 2, 0)
    oval(brush, '#E2C684', 0, tall - 5, ICON_SIZE + 4, 6)
    oval(brush, '#F3DDA6', 1, tall - 4, ICON_SIZE + 2, 6)
    box(brush, '#FFF0C8', 5, tall - 3, 4, 1)
  })
}

/** Now and then the sun catches it. */
const GLINTS = ['...W...', '...W...', '..WWW..', 'WWWWWWW', '..WWW..', '...W...', '...W...']
export function paintGlint(isBig: boolean) {
  return picture(7, 7, (brush) => {
    GLINTS.forEach((row, y) => [...row].forEach((letter, x) => {
      if (letter === 'W' && (isBig || (Math.abs(x - 3) + Math.abs(y - 3) < 3)))
        box(brush, '#FFFFFF', x, y, 1, 1)
    }))
  })
}
