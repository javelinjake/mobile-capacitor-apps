import type { SetStall } from '../stall-people'
import type { Place, Sprite } from '@/world/places/types'
import { lightAt } from '@ld/little-fixing-core'
import { picture } from '@/world/art/paint'
import { paintTableCloth } from '@/world/art/villages/much-rattling/lane-things'
import { lane } from '@/world/places/villages/much-rattling/lane'
import { onItsDay, setStill } from '@/world/still'
import { strollers, theStall } from '../stall-people'
import { STALL } from '../stall-size'

/** Your table in the lane, on a Wednesday dinner time, with the tea room behind it. */

const { width, height } = STALL
/** Two o’clock, whenever you open it, which is broad daylight in every month: the sun is over the viaduct and the tea room is full. */
const LIGHT = lightAt(14 * 60, 'May')
/** The top left of the picture, in the lane’s own pixels. It puts the table where the table is. */
const FROM = { x: 150, y: -60 }

/** What stands behind you, and what the month has put there. Nothing that is strung over the road: it would hang in front of your face. */
const BEHIND = ['tower', 'hour-hand', 'minute-hand', 'window-box', 'sign', 'notices', 'milk', 'name', 'sheep', 'lamp-post']
const isBehind = ({ name, layer, isLit }: Sprite) => BEHIND.includes(name) || (name.startsWith('month-') && layer !== 'over' && !isLit)

export const setLaneStall: SetStall = (about) => {
  const today = onItsDay('much-rattling', lane, about.save)
  // Moved to where the picture has it.
  const behind = today.sprites.filter(isBehind).map(sprite => ({ ...sprite, x: sprite.x - FROM.x, feet: sprite.feet - FROM.y }))
  // The road is not as wide as the pier, and past it is a wall.
  const onTheRoad = strollers(about.customer).map(sprite => ({ ...sprite, feet: sprite.feet - 20 }))
  const place: Place = {
    paint: () => picture(width, height, brush => brush.drawImage(today.paint(), lane.picture.x - FROM.x, lane.picture.y - FROM.y)),
    picture: { x: 0, y: 0, width, height },
    bounds: { x: 0, y: 0, width, height },
    glows: [],
    sprites: [...behind, ...theStall(about, 'Hilda', paintTableCloth), ...onTheRoad],
  }
  const paint = setStill(place, LIGHT)
  return (brush, now, isCalm) => {
    paint(brush, { save: about.save, now, isCalm, lamps: LIGHT.lamps, you: { x: 0, y: 0 } })
  }
}
