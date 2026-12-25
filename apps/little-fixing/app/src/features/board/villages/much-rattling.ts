import type { SetStall } from '../stall-people'
import type { Brush } from '@/world/art/paint'
import type { Place, Sprite } from '@/world/places/types'
import { lightAt } from '@ld/little-fixing-core'
import { box, picture, PLUM } from '@/world/art/paint'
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

/** Mint and white, and a border along the bottom that Hilda did herself. */
function cloth(brush: Brush, wide: number, tall: number) {
  const top = tall - 26
  box(brush, PLUM, 0, top - 1, wide, 21)
  box(brush, '#8FD6CC', 1, top, wide - 2, 19)
  for (let stripe = 5; stripe < wide - 6; stripe += 12)
    box(brush, '#FFFFFF', stripe, top, 6, 16)
  box(brush, '#C4EDE6', 1, top, wide - 2, 1)
  for (let stitch = 3; stitch < wide - 3; stitch += 4)
    box(brush, '#E8604E', stitch, top + 17, 2, 1)
}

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
    sprites: [...behind, ...theStall(about, 'Hilda', cloth), ...strollers(about.customer)],
  }
  const paint = setStill(place, light)
  return (brush, now, isCalm) => {
    paint(brush, { save: about.save, now, isCalm, lamps: light.lamps, you: { x: 0, y: 0 } })
  }
}
