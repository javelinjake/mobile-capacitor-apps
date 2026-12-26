import type { SetStall } from '../stall-people'
import type { Place, Sprite } from '@/world/places/types'
import { lightAt } from '@ld/little-fixing-core'
import { picture } from '@/world/art/paint'
import { paintTableCloth } from '@/world/art/villages/much-rattling/lane-things'
import { lane } from '@/world/places/villages/much-rattling/lane'
import { setStill } from '@/world/still'
import { strollers, theStall } from '../stall-people'
import { STALL } from '../stall-size'

/** Your table in the lane, on a Wednesday dinner time, with the tea room behind it. */

const { width, height } = STALL
/** Two o’clock, whenever you open it: the sun is over the viaduct and the tea room is full. */
const LIGHT = 14 * 60
/** The top left of the picture, in the lane’s own pixels. It puts the table where the table is. */
const FROM = { x: 150, y: -60 }

/** What stands behind you, moved to where the picture has it. */
const BEHIND = ['window-box', 'sign', 'notices', 'milk', 'name', 'sheep', 'lamp-post']
const behind: Sprite[] = lane.sprites
  .filter(({ name }) => BEHIND.includes(name))
  .map(sprite => ({ ...sprite, x: sprite.x - FROM.x, feet: sprite.feet - FROM.y }))

let road: HTMLCanvasElement | null = null
const paintRoad = () => road ??= picture(width, height, brush => brush.drawImage(lane.paint(), lane.picture.x - FROM.x, lane.picture.y - FROM.y))

export const setLaneStall: SetStall = (about) => {
  const light = lightAt(LIGHT)
  const place: Place = {
    paint: paintRoad,
    picture: { x: 0, y: 0, width, height },
    bounds: { x: 0, y: 0, width, height },
    glows: [],
    sprites: [...behind, ...theStall(about, 'Hilda', paintTableCloth), ...strollers(about.customer)],
  }
  const paint = setStill(place, light)
  return (brush, now, isCalm) => {
    paint(brush, { save: about.save, now, isCalm, lamps: light.lamps, you: { x: 0, y: 0 } })
  }
}
