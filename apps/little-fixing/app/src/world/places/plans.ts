import type { PlanId, RoomId, Save, Weather } from '@ld/little-fixing-core'
import type { VaneWay } from '../art/plans/vane'
import type { Moment, Place, Sprite } from './types'
import { arePlansOut, benchSitter, isBandPlaying, isBuilt, isSlideBusy, roofWaiter, soFarOn, stageOfPlan, tallyOfPlans, tinyOnes, village, weatherOn } from '@ld/little-fixing-core'
import { paintBandstand, paintBandstandLit } from '../art/plans/bandstand'
import { paintRaisedBeds } from '../art/plans/beds'
import { paintSeaBench } from '../art/plans/bench'
import { paintPlansBoard } from '../art/plans/board'
import { inHerCoat, paintTins } from '../art/plans/coat'
import { paintLaneOn, paintPathPost, paintStile, paintTrodden } from '../art/plans/footpath'
import { paintPlinth } from '../art/plans/plinth'
import { paintSlide, paintSmallOne, SLIDE } from '../art/plans/slide'
import { paintSmallVillage } from '../art/plans/small-village'
import { paintStonesIn, paintStonesOut } from '../art/plans/stones'
import { paintStopRoof } from '../art/plans/stop-roof'
import { paintStreetLights, paintStreetLightsLit, paintSwitchBox } from '../art/plans/street-lights'
import { paintVane, paintVaneLadder } from '../art/plans/vane'
import { paintNotes } from '../art/street/things'
import { seeThrough, through } from './harbour-helpers'
import { still } from './helpers'
import { takeTurns } from './types'

/**
 * The village plans, each drawn as it grows: pegs and string, half built, and there for good. None of it is there until there
 * are pegs in, and the board and the plinth are not there until the morning after the light. The map has the same places in
 * `core/src/places/plans.ts`.
 */

type Seen = Pick<Moment, 'save'>
const stageOf = (plan: PlanId) => ({ save }: Seen) => stageOfPlan(save, plan)
const whenBuilt = (plan: PlanId) => ({ save }: Seen) => isBuilt(save, plan) ? 'plain' : null
function whileBuilding(plan: PlanId) {
  return ({ save }: Seen) => {
    const stage = stageOfPlan(save, plan)
    return stage === 'done' ? null : stage
  }
}

/** What you said when somebody asked, once it is up: `done/stars`. */
function withTurn(plan: PlanId, look: string | null, mark = '/') {
  return ({ save }: Seen) => {
    const { turn } = soFarOn(save, plan)
    return look && turn && isBuilt(save, plan) ? `${look}${mark}${turn}` : look
  }
}
/** Which of the crowd is there, if any of them are: `taken/3`. */
function withSomebody(plan: PlanId, look: string, who: (save: Save) => { looks: number } | null) {
  return (moment: Seen) => {
    const somebody = who(moment.save)
    return somebody ? `${look}/${somebody.looks}` : stageOf(plan)(moment)
  }
}

/** Something drawn in its three stages and no other way. */
function growing<Look extends string>(plan: PlanId, x: number, feet: number, paint: (look: Look) => HTMLCanvasElement, more: Partial<Sprite> = {}): Sprite {
  return { name: `plan-${plan}`, x, feet, looks: look => paint(look as Look), now: stageOf(plan), ...more }
}

/** Which way the gull on the post office roof is facing. In a wind it cannot make up its mind, and in fog there is nothing to face. */
const WAYS: Record<Weather, readonly VaneWay[]> = { dry: ['left'], wind: ['right', 'towards', 'left', 'towards'], rain: ['right'], fog: ['towards'], snow: ['left'] }
function vaneNow(moment: Moment) {
  const stage = stageOf('vane')(moment)
  const ways = WAYS[weatherOn(moment.save)]
  return stage === 'done' ? ways[takeTurns(moment, ways.length, 0.9)]! : stage
}

/** The lamps along the shops, by the middle of each. */
const TIED = [120, 328, 536]
const LIGHTS_AT = 177
const lengths = TIED.slice(1).map((until, index) => ({ from: TIED[index]!, wide: until - TIED[index]! }))
const lights = lengths.flatMap(({ from, wide }, index): Sprite[] => {
  const at = { x: from, feet: LIGHTS_AT + 18 }
  return [
    { name: `plan-lights-${index}`, ...at, sheet: `plan-lights-${wide}`, layer: 'over', looks: look => paintStreetLights(wide, look as 'done'), now: stageOf('lights') },
    { name: `plan-lights-lit-${index}`, ...at, sheet: `plan-lights-lit-${wide}`, isLit: true, looks: { plain: () => paintStreetLightsLit(wide) }, now: whenBuilt('lights') },
  ]
})

/** Seconds from one go on the slide to the next. */
const A_GO = 4.5
/** Along the slide, from 0 at the top to 1 at the bottom. They sit there for a moment first, and for a moment after. */
const goneDown = (moment: Moment) => Math.min(1, Math.max(0, ((through(moment, A_GO) ?? 0) - 0.2) / 0.3))
const slideAt = { x: 490, feet: 209 }
const slider: Sprite = {
  name: 'plan-slider',
  x: slideAt.x + SLIDE.top.x - 4,
  feet: slideAt.feet - SLIDE.tall + SLIDE.top.y + 6,
  layer: 'over',
  looks: which => paintSmallOne(Number(which), true),
  now: ({ save, now, isCalm }) => isSlideBusy(save) ? String(isCalm ? 0 : Math.floor(now / A_GO) % 3) : null,
  at: (moment) => {
    const down = goneDown(moment)
    return { x: Math.round((SLIDE.end.x - SLIDE.top.x) * down), y: Math.round((SLIDE.end.y - SLIDE.top.y) * down) }
  },
}
/** Whoever is next, with one hand on the ladder. */
const nextUp: Sprite = {
  name: 'plan-next-up',
  x: slideAt.x - 9,
  feet: slideAt.feet - 1,
  looks: which => paintSmallOne(Number(which), false),
  now: ({ save, now, isCalm }) => isSlideBusy(save) ? String(isCalm ? 1 : (Math.floor(now / A_GO) + 1) % 3) : null,
}

const SPRITES: Partial<Record<RoomId, Sprite[]>> = {
  'post-office': [
    { name: 'plans-board', x: 127, feet: 111, looks: ticked => paintPlansBoard(Number(ticked)), now: ({ save }) => arePlansOut(save) ? String(tallyOfPlans(save).done) : null },
  ],
  'street': [
    growing('vane', -2, 71, paintVane, { now: vaneNow }),
    { name: 'plan-vane-ladder', x: 82, feet: 128, looks: { plain: paintVaneLadder }, now: moment => whileBuilding('vane')(moment) && 'plain' },
    growing('lights', 335, 160, paintSwitchBox),
    ...lights,
    growing('roof', 577, 207, paintStopRoof, { now: withSomebody('roof', 'done', roofWaiter), alpha: seeThrough(35, 39, [10, 11]) }),
    growing('coat', 476, 303, paintTins, { now: whileBuilding('coat') }),
    growing('slide', slideAt.x, slideAt.feet, paintSlide, { alpha: seeThrough(30, 32, [10, 11]) }),
    slider,
    nextUp,
    {
      ...growing('small-village', 367, 321, paintSmallVillage),
      now: ({ save }) => {
        const stage = stageOfPlan(save, 'small-village')
        return stage === 'done' ? [withTurn('small-village', 'done', ':')({ save }), ...tinyOnes(village, save)].join('/') : stage
      },
    },
  ],
  'harbour': [
    growing('bench', 524, 127, paintSeaBench, { now: withSomebody('bench', 'taken', benchSitter) }),
    { ...growing('stones', 530, 33, paintStonesOut), now: moment => stageOf('stones')(moment) && `${stageOf('stones')(moment)}/${takeTurns(moment, 2, 1.1)}` },
    {
      ...growing('plinth', 31, 176, paintPlinth),
      now: ({ save }) => {
        const stage = stageOfPlan(save, 'plinth')
        return stage === 'done' ? soFarOn(save, 'plinth').choice! : stage ?? (arePlansOut(save) ? 'empty' : null)
      },
    },
  ],
  'sandbank': [
    { name: 'plan-stones', x: 384, feet: 134, looks: frame => paintStonesIn(Number(frame)), now: moment => whenBuilt('stones')(moment) && String(takeTurns(moment, 2, 1.1)) },
  ],
  'allotments': [
    growing('beds', 351, 401, paintRaisedBeds, { alpha: seeThrough(21, 27, [23]) }),
    { ...still('plan-lane-on', 588, 386, paintLaneOn), layer: 'floor', now: whenBuilt('path') },
    { ...still('plan-stile', 618, 382, paintStile), now: whenBuilt('path') },
  ],
  'observatory': [
    { name: 'plan-trodden', x: 302, feet: 358, layer: 'floor', looks: { half: () => paintTrodden(92, 44), done: () => paintTrodden(160, 48) }, now: moment => stageOf('path')(moment) === 'pegs' ? null : stageOf('path')(moment) },
    growing('path', 391, 337, paintPathPost, { now: moment => withTurn('path', stageOf('path')(moment))(moment) }),
    { ...still('plan-stile', 412, 354, paintStile), now: whenBuilt('path') },
  ],
  'pier': [
    { ...growing('bandstand', 797, 208, paintBandstand, { alpha: seeThrough(49, 53, [9, 10]) }), now: moment => withTurn('bandstand', isBandPlaying(moment.save) ? `playing/${takeTurns(moment, 2, 0.5)}` : stageOf('bandstand')(moment))(moment) },
    { name: 'plan-bandstand-lit', x: 797, feet: 208, isLit: true, looks: { plain: paintBandstandLit }, now: whenBuilt('bandstand') },
    { name: 'plan-band-notes', x: 836, feet: 152, layer: 'over', looks: frame => paintNotes(Number(frame)), now: moment => isBandPlaying(moment.save) ? String(takeTurns(moment, 3, 0.6)) : null },
  ],
}

/** Under the lights, and round the bandstand. In the picture’s own pixels, so the place’s left and top come off. */
function glowsFor(room: RoomId, { picture: { x, y } }: Place): Place['glows'] {
  const pool = (plan: PlanId, at: number, down: number, wide: number, tall: number) => ({ x: at - x, y: down - y, reach: { x: wide, y: tall }, when: (save: Save) => isBuilt(save, plan) })
  if (room === 'street')
    return [172, 224, 276, 380, 432, 484].map(at => pool('lights', at, 194, 40, 26))
  return room === 'pier' ? [pool('bandstand', 824, 200, 56, 34)] : []
}

/** There is a puddle where the small village goes, and nothing shines in it once there is a village on top. */
const UNDER_THE_VILLAGE = 'puddle-lit-7'
function dried(sprite: Sprite): Sprite {
  const { name, now } = sprite
  return name === UNDER_THE_VILLAGE ? { ...sprite, now: moment => ['half', 'done'].includes(stageOf('small-village')(moment) ?? '') ? null : now ? now(moment) : 'plain' } : sprite
}

/** Every tram that stops anywhere has another behind it in the coat, whichever way that place draws it, and only one of them is ever there. */
function inItsCoat(sprite: Sprite): Sprite[] {
  if (sprite.name !== 'tram')
    return [sprite]
  const { looks, now, cracked } = sprite
  const coatOn = ({ save }: Seen) => {
    const stage = stageOf('coat')({ save })
    return stage === 'half' || stage === 'done' ? stage : null
  }
  const asItWas = (look: Sprite['now']) => (moment: Moment) => coatOn(moment) ? null : look?.(moment) ?? null
  const coated = (look: Sprite['now']) => (moment: Moment) => {
    const [coat, was] = [coatOn(moment), look?.(moment)]
    return coat && was ? `${was}/${coat}` : null
  }
  return [
    { ...sprite, now: asItWas(now), ...cracked && { cracked: asItWas(cracked) } },
    {
      ...sprite,
      name: 'plan-tram',
      looks: (name) => {
        const [look, coat] = name.split('/') as [string, 'half' | 'done']
        return inHerCoat(coat, () => typeof looks === 'function' ? looks(look) : looks[look]!())
      },
      now: coated(now),
      ...cracked && { cracked: coated(cracked) },
    },
  ]
}

/** The same places, with these in them. */
export function withPlansSprites(places: Record<RoomId, Place>): Record<RoomId, Place> {
  const entries = Object.entries(places).map(([id, place]) => {
    const mine = SPRITES[id as RoomId] ?? []
    return [id, { ...place, sprites: [...place.sprites.flatMap(inItsCoat).map(dried), ...mine], glows: [...place.glows, ...glowsFor(id as RoomId, place)] }]
  })
  return Object.fromEntries(entries)
}
