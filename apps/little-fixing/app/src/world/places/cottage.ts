import type { Moment, Place, Sprite } from './types'
import { hasGotRound, isIn } from '@ld/little-fixing-core'
import { COTTAGE_PICTURE, HEARTH, LENS_LAMP, paintCottage, paintCottageLit, paintDriversBag, paintDuster, paintFire, paintJigsaw, paintNote, paintTimetables, paintTramBell, paintTramSideboard } from '../art/insides/cottage'
import { paintSettee } from '../art/kit/furniture'
import { paintFloorLamp } from '../art/kit/lamps'
import { paintHousePlant, paintRadio } from '../art/kit/small-things'
import { paintTramStop } from '../art/kit/street-things'
import { catSprite } from './common'
import { through, whileIt } from './harbour-helpers'
import { still } from './helpers'
import { takeTurns, untilMended } from './types'

/** Len's. It is very quiet in here until the radio has a knob. */

const { left, top, width, height } = COTTAGE_PICTURE
const picture = { x: -left, y: -top, width, height }
const isTramOut = isIn('tram-lever')
const stillHere = whileIt(save => !isTramOut(save))
const hasKnob = isIn('radio-knob')
const RADIO = { x: 68, feet: -15 }

const FLOATS = 2.6
/** Up from the radio and gone, one after another. Two of them stay put when things should be calm. */
function note(which: number): Sprite {
  const along = (moment: Pick<Moment, 'now' | 'isCalm'>) => through(moment, FLOATS, which * FLOATS / 2) ?? 0.3 + which * 0.25
  return {
    name: `note-${which}`,
    sheet: 'note',
    layer: 'over',
    x: RADIO.x + 14 + which * 7,
    feet: RADIO.feet - 14,
    looks: { one: () => paintNote(false), pair: () => paintNote(true) },
    now: ({ save }) => !hasKnob(save) ? null : which ? 'pair' : 'one',
    alpha: moment => Math.min(1, (1 - along(moment)) * 2),
    at: moment => ({ x: Math.round(Math.sin(along(moment) * 7) * 3), y: Math.round(along(moment) * -20) }),
  }
}

const fire = { x: HEARTH.x, feet: HEARTH.y + 24, looks: { 0: () => paintFire(0), 1: () => paintFire(1), 2: () => paintFire(2) }, sheet: 'fire', now: (moment: Moment) => String(takeTurns(moment, 3, 0.22)) }

export const cottage: Place = {
  paint: paintCottage,
  paintLit: paintCottageLit,
  hasWayOutBelow: true,
  picture,
  bounds: picture,
  sprites: [
    { ...fire, name: 'fire', layer: 'floor' },
    { ...fire, name: 'fire-lit', isLit: true },
    { name: 'radio', layer: 'floor', part: 'radio-knob', ...RADIO, looks: { broken: () => paintRadio({ hasKnob: false }), mended: () => paintRadio() }, now: untilMended('radio-knob') },
    still('duster', 90, RADIO.feet, paintDuster, { layer: 'floor' }),
    note(0),
    note(1),
    still('bell', 137, -21, paintTramBell, { layer: 'floor', now: stillHere }),
    still('sideboard', 126, 17, paintTramSideboard),
    catSprite(14, 32),
    still('lamp', LENS_LAMP.x, LENS_LAMP.y + 43, () => paintFloorLamp({ tone: 'yellow' })),
    still('armchair', 56, 63, () => paintSettee({ tone: 'green', throwOver: 'coral' })),
    { name: 'jigsaw', x: 125, feet: 64, looks: { missing: () => paintJigsaw(false), finished: () => paintJigsaw(true) }, now: ({ save }) => hasGotRound('tram-lever')(save) ? 'finished' : 'missing' },
    still('timetables', -1, 95, paintTimetables),
    still('bag', 111, 127, paintDriversBag, { now: stillHere }),
    still('fern', -1, 127, () => paintHousePlant('fern', 'yellow')),
    still('tram-stop', 130, 127, () => paintTramStop('Tram')),
  ],
  glows: [
    { x: left + LENS_LAMP.x + 8, y: top + LENS_LAMP.y + 10, reach: { x: 72, y: 70 } },
    { x: left + 24, y: top + 4, reach: { x: 60, y: 56 } },
    { x: left + 148, y: top + 40, reach: { x: 56, y: 60 } },
  ],
}
