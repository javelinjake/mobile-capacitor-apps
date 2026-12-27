import type { Place } from '../../types'
import { isIn } from '@ld/little-fixing-core'
import { paintLampOnAFlex } from '../../../art/insides/flex'
import { FERRY_HOUSE_PICTURE, FERRY_LAMP, paintBobbins, paintFerryHouse, paintFerryHouseLit, paintFrogBook, paintGramophone, paintHouseStove, paintJigsaw, paintLoom, paintLostProperty, paintSpareOars, paintWool } from '../../../art/villages/nether-creak/ferry-house'
import { turnsWith } from '../../backwards'
import { still } from '../../helpers'
import { takeTurns, untilMended } from '../../types'
import { isTurning, sinceMorning, withTheWheel } from './goes-round'

/** Inside the ferry house: Osk's half, Jory's half, and a line that only one of them can keep to. */

const { left, top, width, height } = FERRY_HOUSE_PICTURE
const picture = { x: -left, y: -top, width, height }

export const ferryHouse: Place = {
  paint: paintFerryHouse,
  paintLit: paintFerryHouseLit,
  hasWayOutBelow: true,
  picture,
  bounds: picture,
  sprites: [
    still('frog-book', 16, 18, paintFrogBook),
    still('lost-property', 63, 18, paintLostProperty),
    { name: 'gramophone', breaksWith: 'mill-wheel', x: 92, feet: 18, looks: paintGramophone, now: withTheWheel(4, 0.2, 'still/0') },
    { name: 'bobbins', part: 'bobbin-ends', x: 126, feet: 19, looks: paintBobbins, now: untilMended('bobbin-ends') },
    {
      name: 'loom',
      part: 'loom',
      x: 175,
      feet: 19,
      looks: paintLoom,
      now: (moment) => {
        // The flag first. After that it is a scarf, for the goose.
        const cloth = isIn('flag-clips')(moment.save) ? 'scarf' : 'flag'
        return !isIn('loom')(moment.save) ? `broken/${cloth}/0` : `mended/${cloth}/${isTurning(moment.save) ? turnsWith('loom', moment, 2, 0.35) : 0}`
      },
    },
    { name: 'jigsaw', x: 47, feet: 80, looks: { edges: () => paintJigsaw(false), nearly: () => paintJigsaw(true) }, now: moment => sinceMorning('flag-clips')(moment) ? 'nearly' : 'edges' },
    { name: 'stove', x: -2, feet: 96, looks: glow => paintHouseStove(Number(glow)), now: moment => String(takeTurns(moment, 2, 0.7)) },
    still('wool', 206, 96, paintWool),
    still('oars', 240, 64, paintSpareOars),
    still('lamp', FERRY_LAMP.x, FERRY_LAMP.y + FERRY_LAMP.drop + 10, () => paintLampOnAFlex({ tone: 'navy', drop: FERRY_LAMP.drop }), { layer: 'over' }),
  ],
  glows: [
    { x: left + FERRY_LAMP.x + 8, y: top + 58, reach: { x: 84, y: 66 } },
    { x: left + 12, y: top + 86, reach: { x: 56, y: 44 } },
    { x: left + 190, y: top + 40, reach: { x: 92, y: 66 } },
  ],
}
