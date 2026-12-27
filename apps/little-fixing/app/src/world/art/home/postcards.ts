import { box, outlined, picture } from '../paint'
import { paintPostcard } from '../postcards'

/** The cork over your bed, with a place on it for a postcard from each of the first twenty-four. It goes up with the first of them. */

const [ACROSS, DOWN] = [6, 4]
const CARD = { width: 4, height: 3 }
const STEP = { x: 5, y: 5 }
export const CORK = { width: ACROSS * STEP.x + 3, height: DOWN * STEP.y + 3 }

const fromTheMiddle = ({ x, y }: { x: number, y: number }) => Math.abs(x - (ACROSS - 1) / 2 + 0.1) + Math.abs(y - (DOWN - 1) / 2 + 0.2) * 1.4
/** The first goes up in the middle and the rest round it, so it never looks as if there are any missing. */
const PLACES = Array.from({ length: ACROSS * DOWN }, (_, index) => ({ x: index % ACROSS, y: Math.floor(index / ACROSS) })).sort((one, other) => fromTheMiddle(one) - fromTheMiddle(other))

/** `names` is the pictures that are up, by place, with nothing between the slashes for a place that has not written. */
export function paintCork(names: string) {
  return picture(CORK.width, CORK.height, (brush) => {
    outlined(brush, '#C99A5B', 0, 0, CORK.width, CORK.height)
    box(brush, '#E3B878', 1, 1, CORK.width - 2, 1)
    for (let fleck = 0; fleck < 24; fleck++)
      box(brush, '#B98546', 2 + (fleck * 7) % (CORK.width - 4), 3 + (fleck * 11) % (CORK.height - 5), 1, 1)
    names.split('/').forEach((name, index) => {
      if (!name)
        return
      // Past the last place they go up over the first, the way they do on anybody’s.
      const spot = PLACES[index % PLACES.length]!
      const [x, y] = [2 + spot.x * STEP.x, 2 + spot.y * STEP.y]
      box(brush, '#FFFFFF', x, y, CARD.width, CARD.height + 1)
      brush.drawImage(paintPostcard(name), x, y, CARD.width, CARD.height)
      // The pin.
      box(brush, '#E8604E', x + 1, y - 1, 1, 1)
    })
  })
}
