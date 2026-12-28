import type { RoomId, Save } from '@ld/little-fixing-core'
import type { Moment, Place, Sprite } from './types'
import { flashing, hasAnswered, hasComeUp, isLitAt, isMerrinHere, unread, weatherOn } from '@ld/little-fixing-core'
import { paintAlso, paintChart, paintFogHorn, paintMooring, paintNote, paintPump } from '../art/harbour/other-light'
import { CRANK, DESK, FAR, paintCrank, paintPost, paintShutter, paintSkerry, paintSkerryLit, paintWheelDesk, SHUTTER } from '../art/lighthouse/other-light'
import { bobs, through, whileIt } from './harbour-helpers'
import { isNight } from './hill-helpers'
import { takeTurns } from './types'

/**
 * What The Other Light puts in the lens room and on the quay, and a letter on your mat. None of it is there until its turn
 * comes. The light across the water says, in the real code and out in the dark, exactly what it says on its own page.
 */

/** Null until its turn, `broken` until the part is in, and then `mended`. */
const stageOf = (part: string) => ({ save }: Pick<Moment, 'save'>) => save.fitted[part] ? 'mended' : hasComeUp(save, part) ? 'broken' : null

/** Over the horizon and it is on, for as long as there is no fog in the way. */
const canSee = (save: Save) => flashing(save) !== null && weatherOn(save) !== 'fog'
/** Lit at this moment. With things kept still it only shines: what it is saying is written down on its page. */
const isFlashing = ({ save, now, isCalm }: Moment) => canSee(save) && (isCalm || isLitAt(flashing(save)!, now * 1000))

function farLight(x: number, feet: number): Sprite[] {
  const at = { x: x - Math.floor(FAR.wide / 2), feet }
  const now = (moment: Moment) => isFlashing(moment) ? 'plain' : null
  return [
    { name: 'skerry', ...at, layer: 'floor', looks: { day: () => paintSkerry(false), night: () => paintSkerry(true) }, now: ({ save }) => !canSee(save) ? null : isNight({ save }) > 0.5 ? 'night' : 'day' },
    // By day it is only a glint, and after dark it is the brightest thing out there.
    { name: 'skerry-by-day', sheet: 'skerry-lit', ...at, looks: { plain: paintSkerryLit }, now, alpha: moment => 0.75 * (1 - isNight(moment)) },
    { name: 'skerry-lit', sheet: 'skerry-lit', ...at, isLit: true, looks: { plain: paintSkerryLit }, now, alpha: isNight },
  ]
}

/** What you are working the shutter to say comes and goes in a second, so it only opens now and then, for the look of it. */
const isOpen = (moment: Moment) => (through(moment, 9) ?? 1) < 0.09

const SPRITES: Partial<Record<RoomId, Sprite[]>> = {
  'kitchen': [
    { name: 'post', x: 79, feet: 109, layer: 'floor', looks: look => paintPost(Number(look)), now: ({ save }) => unread(save).length > 0 ? String(unread(save).length) : null },
  ],
  'lens-room': [
    ...farLight(71, -40),
    {
      name: 'shutter',
      x: 56 - SHUTTER.wide / 2,
      feet: 14,
      part: 'shutter-slats',
      looks: look => paintShutter(look as Parameters<typeof paintShutter>[0]),
      now: moment => stageOf('shutter-slats')(moment) === 'mended' ? moment.save.fitted['shutter-handle'] && isOpen(moment) ? 'open' : 'shut' : stageOf('shutter-slats')(moment),
    },
    {
      name: 'crank',
      x: 40 - CRANK.wide / 2,
      feet: 31,
      part: 'shutter-handle',
      looks: look => look === 'broken' ? paintCrank(false) : paintCrank(true, Number(look)),
      now: moment => stageOf('shutter-handle')(moment) === 'mended' ? isOpen(moment) ? String(takeTurns(moment, 4, 0.2)) : '1' : stageOf('shutter-handle')(moment),
    },
    { name: 'wheel-desk', x: 24 - DESK.wide / 2, feet: 128, part: 'code-wheel', looks: { broken: () => paintWheelDesk(false), mended: () => paintWheelDesk(true) }, now: stageOf('code-wheel') },
  ],
  'harbour': [
    ...farLight(446, -38),
    { name: 'chart', x: 11, feet: 289, part: 'chart-clips', looks: { broken: () => paintChart(false), mended: () => paintChart(true) }, now: stageOf('chart-clips') },
    {
      name: 'pump',
      x: 47,
      feet: 321,
      part: 'pump-flap',
      looks: look => paintPump(look !== 'broken', look === 'up'),
      now: moment => stageOf('pump-flap')(moment) === 'mended' ? ['up', 'down', 'down'][takeTurns(moment, 3, 0.8)]! : stageOf('pump-flap')(moment),
    },
    { name: 'fog-horn', x: 507, feet: 240, part: 'fog-horn-reed', looks: { broken: () => paintFogHorn(false), mended: () => paintFogHorn(true) }, now: stageOf('fog-horn-reed') },
    // One low note, in fog and at no other time. And birthdays.
    { name: 'fog-note', x: 495, feet: 221, breaksWith: 'fog-horn-reed', looks: frame => paintNote(Number(frame)), now: moment => moment.save.fitted['fog-horn-reed'] && weatherOn(moment.save) === 'fog' && (through(moment, 8) ?? 1) < 0.25 ? String(takeTurns(moment, 3, 0.6)) : null },
    { name: 'mooring', x: 351, feet: 162, part: 'mooring-ring', looks: { broken: () => paintMooring(false), mended: () => paintMooring(true) }, now: stageOf('mooring-ring') },
    // Nobody fits anything to it, so nothing flies off it.
    { name: 'also', x: 316, feet: 196, looks: { plain: paintAlso }, now: whileIt(isMerrinHere), at: bobs(1.4) },
  ],
}

/** The same places, with these in them. Whoever has said they are coming has a place to tie up, so the gull has to find another rope. */
export function withOtherLightSprites(places: Record<RoomId, Place>): Record<RoomId, Place> {
  const mine = Object.entries(SPRITES).map(([id, sprites]) => {
    const place = places[id as RoomId]
    const there = place.sprites.map((sprite): Sprite => sprite.name.startsWith('jetty-') ? { ...sprite, now: ({ save }) => hasAnswered(save, 'coming-over') ? null : 'plain' } : sprite)
    return [id, { ...place, sprites: [...there, ...sprites] }]
  })
  return { ...places, ...Object.fromEntries(mine) }
}
