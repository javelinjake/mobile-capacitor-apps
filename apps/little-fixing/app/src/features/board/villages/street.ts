import type { SetStall } from '../stall-people'
import type { Place, Sprite } from '@/world/places/types'
import { isStallEarly, lightAt } from '@ld/little-fixing-core'
import { picture } from '@/world/art/paint'
import { street } from '@/world/places/street'
import { onItsDay, setStill } from '@/world/still'
import { strollers, theStall } from '../stall-people'
import { STALL } from '../stall-size'

/** Pat’s step on a Saturday evening, with your table on it, until there is a pier to be on. */

const { width, height } = STALL
/** The lamps have just come on, the same as on the pier. When there is something on in the evening it is out at dinner time, and it looks it. */
const DUSK = lightAt(21 * 60 + 10, 'May')
const BY_DAY = lightAt(14 * 60, 'May')
/** The top left of the picture, in the high street’s own pixels. It puts the post office behind you. */
const FROM = { x: -34, y: 0 }

/** What is on the houses and along the kerb there. Nothing with somewhere to be. */
const BEHIND = ['letterbox', 'greenhouse', 'greenhouse-lit', 'lamp-lane', 'worn-name', 'tomatoes']
const isBehind = ({ name }: Sprite) => BEHIND.includes(name) || (name.startsWith('month-') && !name.includes('people'))
const moved = <Spot extends { x: number, y?: number, feet?: number }>(spot: Spot): Spot => ({ ...spot, x: spot.x - FROM.x })

export const setStepStall: SetStall = (about) => {
  const light = isStallEarly(about.save.day) ? BY_DAY : DUSK
  const today = onItsDay('street', street.street, about.save)
  const { picture: whole } = street.street
  const place: Place = {
    paint: () => picture(width, height, brush => brush.drawImage(today.paint(), whole.x - FROM.x, whole.y - FROM.y)),
    paintLit: () => picture(width, height, brush => brush.drawImage(today.paintLit!(), whole.x - FROM.x, whole.y - FROM.y)),
    picture: { x: 0, y: 0, width, height },
    bounds: { x: 0, y: 0, width, height },
    // The street’s are measured from the edge of its own picture.
    glows: (today.glows ?? []).map(glow => ({ ...glow, x: glow.x + whole.x - FROM.x })),
    sprites: [...today.sprites.filter(isBehind).map(moved), ...theStall(about, 'Pat'), ...strollers(about.customer)],
  }
  const paint = setStill(place, light)
  return (brush, now, isCalm) => {
    paint(brush, { save: about.save, now, isCalm, lamps: light.lamps, you: { x: 0, y: 0 } })
  }
}
