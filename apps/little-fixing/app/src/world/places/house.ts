import type { RewardId, RoomId, Save } from '@ld/little-fixing-core'
import type { Moment, Place, Sprite } from './types'
import { hasComeRound, hasReward, isCatIn, isHouseLit, isPartyOn, isUnpacked, shelfHolds, windowHolds } from '@ld/little-fixing-core'
import { paintMaize, paintStallSign, paintTakenCard } from '../art/home/given'
import { AIRER, DOOR_STOP, KETTLE, paintAirer, paintCatFlap, paintDoorStop, paintIroningBoard, paintKettleLid } from '../art/home/house-kitchen'
import { LANTERNS_TALL, paintLandingWindow, paintLanterns, paintPaperChain, paintPartyCake, paintPatsWindow, paintWindowBox, paintWindowLamp, PATS_WINDOW, WINDOW_BOX } from '../art/home/house-party'
import { CURTAIN, paintAiringCupboard, paintCurtain, paintCurtainDown, paintHomeShelf, paintInTheBath, paintLandingLamp, paintLandingLampLit } from '../art/home/house-upstairs'
import { icon } from '../art/icons'
import { KITCHEN_PICTURE } from '../art/kitchen'
import { ROOM_PICTURE } from '../art/room'
import { STREET_PICTURE } from '../art/street/layout'
import { catSprite } from './common'
import { takeTurns } from './types'

/**
 * What goes wrong in your own house as the year goes on. Each is broken from the morning it goes, and does some small thing
 * of its own once it is mended. Where you walk up to them, and when, is the map’s business.
 */

/** Null until its day, `broken` until the part is in, and then `mended`. */
const stageOf = (part: string) => (save: Save) => save.fitted[part] ? 'mended' : hasComeRound(save, part) ? 'broken' : null

/** For a while out of every so many seconds, and never when things should be calm. */
const nowAndThen = ({ now, isCalm }: Moment, every: number, lasts: number) => !isCalm && now % every < lasts

/** Seconds since this was last seen broken, so that mending it can be something you watch. It is a long time for anybody who was not here. */
function sinceBroken(part: string) {
  let seen = Number.NEGATIVE_INFINITY
  return ({ save, now }: Moment) => {
    if (!save.fitted[part])
      seen = now
    return now < seen ? Number.POSITIVE_INFINITY : now - seen
  }
}

const whileThePartyIsOn = ({ save }: Moment) => isPartyOn(save) ? 'plain' : null
/** Once you have been given it, and for as long as what it is hung on holds. */
const given = (reward: RewardId, part?: string) => ({ save }: Moment) => hasReward(save, reward) && (!part || save.fitted[part]) ? 'plain' : null

/** Paper lanterns from one side to the other, for one evening. `y` is where the string is tied. */
function lanterns(name: string, x: number, width: number, y: number): Sprite[] {
  const where = { x, feet: y + LANTERNS_TALL }
  return [
    { name: `${name}-lanterns`, layer: 'over', ...where, looks: { plain: () => paintLanterns(width, false) }, now: whileThePartyIsOn },
    { name: `${name}-lanterns-lit`, isLit: true, ...where, looks: frame => paintLanterns(width, true, Number(frame)), now: moment => isPartyOn(moment.save) ? String(takeTurns(moment, 3, 0.7)) : null },
  ]
}

/** What is on a shelf, as the name of a look, and back again as pictures. A gap is a gap. */
const listed = (keys: readonly (string | null)[]) => keys.map(key => key ?? '').join('/')
const drawn = (look: string) => look.split('/').map(key => key ? icon(key) : null)

const kettle = stageOf('kettle-lid-knob')
const doorStop = stageOf('door-stop')
const catFlap = stageOf('cat-flap-hinge')
const airer = stageOf('clothes-airer')
const airerSince = sinceBroken('clothes-airer')
/** How far down it starts when it goes up on its wheels, and how long it takes. */
const GOES_UP = { far: 56, seconds: 1.4 }

const kitchen: Sprite[] = [
  {
    name: 'kettle-lid',
    part: 'kettle-lid-knob',
    x: 17,
    feet: KETTLE.height - 49,
    looks: look => paintKettleLid(look as Parameters<typeof paintKettleLid>[0]),
    now: (moment) => {
      const stage = kettle(moment.save)
      if (stage === 'broken')
        return ['broken', 'broken-up'][takeTurns(moment, 2, 0.24)]!
      return stage && nowAndThen(moment, 11, 3.2) ? ['sings', 'sings-on'][takeTurns(moment, 2, 0.4)]! : stage
    },
  },
  {
    name: 'ironing-board',
    x: 109,
    feet: 5,
    looks: { plain: paintIroningBoard },
    now: ({ save }) => isUnpacked(save) && !catFlap(save) ? 'plain' : null,
  },
  {
    name: 'cat-flap',
    part: 'cat-flap-hinge',
    x: 107,
    feet: 4,
    looks: look => paintCatFlap(look as Parameters<typeof paintCatFlap>[0]),
    now: (moment) => {
      const stage = catFlap(moment.save)
      if (stage === 'broken')
        return nowAndThen(moment, 3.7, 0.2) ? 'broken-blink' : 'broken'
      return stage && nowAndThen(moment, 9, 1.4) ? ['swings-in', 'mended', 'swings-out', 'mended'][Math.floor(moment.now % 9 / 0.35)]! : stage
    },
  },
  {
    name: 'door-stop',
    part: 'door-stop',
    x: 94,
    feet: 100 + DOOR_STOP.height,
    looks: look => paintDoorStop(look as Parameters<typeof paintDoorStop>[0]),
    now: moment => doorStop(moment.save) === 'broken' && nowAndThen(moment, 4.2, 0.35) ? 'broken-bang' : doorStop(moment.save),
  },
  {
    name: 'airer',
    part: 'clothes-airer',
    layer: 'over',
    x: 102,
    feet: AIRER.down.height - 52,
    looks: look => paintAirer(look as Parameters<typeof paintAirer>[0]),
    now: (moment) => {
      const stage = airer(moment.save)
      if (!stage)
        return isUnpacked(moment.save) ? 'up' : null
      return nowAndThen(moment, 2.6, 0.5) ? `${stage}-drip` : stage
    },
    at: (moment) => {
      const since = airerSince(moment)
      const isDown = airer(moment.save) === 'broken'
      const still = isDown ? 0 : AIRER.up.height - AIRER.down.height
      const left = isDown || moment.isCalm ? 0 : Math.max(0, 1 - since / GOES_UP.seconds)
      return { x: 0, y: still + Math.round(GOES_UP.far * left) }
    },
  },
  ...lanterns('kitchen', 0, 176, -50),
  { name: 'party-cake', x: 126, feet: 65.1, looks: { plain: paintPartyCake }, now: whileThePartyIsOn, at: () => ({ x: 0, y: -21 }) },
]

const curtain = stageOf('curtain-rail-end')
const lamp = stageOf('landing-lamp')
/** Lit for long enough that you would draw them. */
const DUSK = 0.4
const theCat = catSprite(12, 56)

const bedroom: Sprite[] = [
  {
    name: 'curtain',
    part: 'curtain-rail-end',
    x: 30,
    feet: CURTAIN.height - 47,
    looks: look => paintCurtain(look as Parameters<typeof paintCurtain>[0]),
    now: ({ save, lamps }) => curtain(save) === 'mended' && lamps > DUSK ? 'drawn' : curtain(save),
  },
  { name: 'curtain-down', part: 'curtain-rail-end', layer: 'floor', x: 37, feet: 12, looks: { broken: paintCurtainDown }, now: ({ save }) => curtain(save) === 'broken' ? 'broken' : null },
  { name: 'landing-lamp', part: 'landing-lamp', x: 60, feet: 160, looks: look => paintLandingLamp(look as Parameters<typeof paintLandingLamp>[0]), now: ({ save }) => lamp(save) },
  { name: 'landing-lamp-lit', breaksWith: 'landing-lamp', isLit: true, x: 60, feet: 160, looks: { plain: paintLandingLampLit }, now: ({ save }) => lamp(save) === 'mended' ? 'plain' : null },
  { ...theCat, name: 'house-cat', now: moment => isCatIn(moment.save) ? theCat.now!(moment) : null },
  {
    name: 'home-shelf',
    x: 128,
    feet: 160,
    looks: keys => paintHomeShelf(drawn(keys)),
    now: ({ save }) => shelfHolds(save) > 0 ? listed(save.homeShelf) : null,
  },
  { name: 'paper-chain', layer: 'over', x: 0, feet: -38, looks: { plain: () => paintPaperChain(176) }, now: whileThePartyIsOn },
]

const bath = stageOf('bath-plug')
const bathSince = sinceBroken('bath-plug')
/** Seconds the bath takes to fill, which is no time at all. */
const FILLS = 1.3
/** The duck has always been on the end of the bath. With this much water in it, it goes from one end to the other. */
const AT_SEA = { from: 26, far: 22, seconds: 9 }
const sailed = ({ now, isCalm }: Moment) => isCalm ? 0.5 : 0.5 + Math.sin(now / AT_SEA.seconds * Math.PI * 2) / 2

const bathroom: Sprite[] = [
  {
    name: 'in-the-bath',
    part: 'bath-plug',
    // Behind the duck, and behind the shower wherever that is lying.
    x: 0,
    feet: 7,
    at: () => ({ x: 0, y: 13 }),
    looks: look => paintInTheBath(look as Parameters<typeof paintInTheBath>[0]),
    now: (moment) => {
      const stage = bath(moment.save)
      if (stage === 'broken')
        return nowAndThen(moment, 1.6, 0.4) ? 'broken-drip' : 'broken'
      return stage && !moment.isCalm && bathSince(moment) < FILLS ? 'filling' : stage && ['mended', 'laps'][takeTurns(moment, 2, 0.9)]!
    },
  },
  {
    name: 'airing-cupboard',
    x: 18,
    feet: 97,
    looks: look => paintAiringCupboard(look !== 'shut', Number(look)),
    now: moment => hasReward(moment.save, 'airing-cupboard') ? String(takeTurns(moment, 2, 1.2)) : isUnpacked(moment.save) ? 'shut' : null,
  },
]

const windowBox = stageOf('window-box-brackets')
/** One on every sill, from the housewarming on. */
const SILLS = [[183, 56], [239, 56], [178, 86], [248, 86]] as const

const garden: Sprite[] = [
  {
    name: 'window-box',
    part: 'window-box-brackets',
    x: 238,
    feet: 84 + WINDOW_BOX.height,
    looks: look => paintWindowBox(look as Parameters<typeof paintWindowBox>[0]),
    // Once you know about it, Bex props it up with the spade.
    now: ({ save }) => windowBox(save) === 'broken' && save.asked.includes('window-box-brackets') ? 'propped' : windowBox(save),
  },
  {
    name: 'landing-window',
    breaksWith: 'landing-lamp',
    isLit: true,
    x: 240,
    feet: 55,
    looks: look => paintLandingWindow(look as Parameters<typeof paintLandingWindow>[0]),
    now: ({ save }) => lamp(save) === 'broken' ? 'dark' : lamp(save) && 'warm',
  },
  ...SILLS.flatMap(([x, feet], index): Sprite[] => {
    const now = ({ save }: Moment) => isHouseLit(save) ? 'plain' : null
    return [
      { name: `window-lamp-${index}`, sheet: 'window-lamp', layer: 'floor', x, feet, looks: { plain: () => paintWindowLamp(false) }, now },
      { name: `window-lamp-lit-${index}`, sheet: 'window-lamp-lit', isLit: true, x, feet, looks: { plain: () => paintWindowLamp(true) }, now },
    ]
  }),
  ...lanterns('garden', 164, 104, 60),
]

const street: Sprite[] = [
  {
    name: 'good-window',
    layer: 'floor',
    x: 131 - STREET_PICTURE.left,
    feet: 127 + PATS_WINDOW.height,
    looks: keys => paintPatsWindow(drawn(keys)),
    now: ({ save }) => windowHolds(save) > 0 ? listed(save.patsWindow) : null,
  },
]

/** Over the front of the awning, which has to be up first. */
const pier: Sprite[] = [{ name: 'stall-sign', x: 162, feet: 208.3, breaksWith: 'stall-pegs', looks: { plain: paintStallSign }, now: given('painted-sign', 'stall-pegs'), at: () => ({ x: 0, y: -88 }) }]
const railcar: Sprite[] = [{ name: 'taken', x: 48, feet: 1, looks: { plain: paintTakenCard }, now: given('window-seat') }]

/** At the back of Fitz’s onions, where the path along the greenhouse goes behind it. */
const allotments: Sprite[] = [{ name: 'maize', x: 15, feet: 212, looks: { plain: paintMaize }, now: given('maize') }]

const HOUSE: Partial<Record<RoomId, Sprite[]>> = { kitchen, bedroom, bathroom, garden, allotments, street, pier, railcar }

/** Two pools of light from the lanterns and all those candles, so that you can see who has come. */
const PARTY_LIGHTS = [{ x: 40, y: 34, reach: { x: 96, y: 92 } }, { x: 112, y: 50, reach: { x: 96, y: 92 } }]
/** The lamp at the top of the stairs is the only one down that end of the room. */
const GLOWS: Partial<Record<RoomId, Place['glows']>> = {
  kitchen: PARTY_LIGHTS.map(({ x, y, reach }) => ({ x: KITCHEN_PICTURE.left + x, y: KITCHEN_PICTURE.top + y, reach, when: isPartyOn })),
  bedroom: [{ x: ROOM_PICTURE.left + 72, y: ROOM_PICTURE.top + 122, reach: { x: 70, y: 56 }, when: save => lamp(save) === 'mended', breaksWith: 'landing-lamp' }],
}

/** What was there already, and takes notice: the cat has a bed to go to, and the duck has gone to sea. */
const TAKES_NOTICE: Partial<Record<RoomId, Record<string, (sprite: Sprite) => Sprite>>> = {
  garden: { cat: sprite => ({ ...sprite, now: moment => isCatIn(moment.save) ? null : sprite.now!(moment) }) },
  bathroom: {
    duck: sprite => ({
      ...sprite,
      at: (moment) => {
        const { x, y } = sprite.at!(moment)
        return bath(moment.save) === 'mended' ? { x: x + AT_SEA.from - sprite.x + Math.round(sailed(moment) * AT_SEA.far), y: y + 5 } : { x, y }
      },
    }),
  },
}

/** The same places, with these in them. */
export function withHouseSprites(places: Record<RoomId, Place>): Record<RoomId, Place> {
  const mine = Object.entries(HOUSE).map(([id, sprites]) => {
    const place = places[id as RoomId]
    const notices = TAKES_NOTICE[id as RoomId] ?? {}
    return [id, { ...place, sprites: [...place.sprites.map(sprite => notices[sprite.name]?.(sprite) ?? sprite), ...sprites], glows: [...place.glows, ...GLOWS[id as RoomId] ?? []] }]
  })
  return { ...places, ...Object.fromEntries(mine) }
}
