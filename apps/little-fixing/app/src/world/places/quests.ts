import type { Quest, QuestThing, RoomId, Save } from '@ld/little-fixing-core'
import type { Moment, Place, Sprite } from './types'
import { answerTo, findQuest, isDone, isOver, isShown, village } from '@ld/little-fixing-core'
import { paintBiscuitTrolley, paintVisitorsBook } from '../art/quests/cafe'
import { paintChessSet, paintSecondDrum } from '../art/quests/flats'
import { paintBottle, paintBottleOnSand, paintGullAtWork, paintPageNine, paintPerch, paintShopBell, paintSteps } from '../art/quests/harbour'
import { paintDarkCorner, paintGhostGlow, paintPostcardRack, paintPostcardWall } from '../art/quests/indoors'
import { paintCertificates, paintEyes, paintJudgingTable, paintOrganCards, paintOwlBox, paintPlatformLetters, paintToffeeTin, paintWatch } from '../art/quests/outdoors'
import { paintBoxOfBooks, paintLaneShelf, paintLeavesLit, paintLitBench, paintPunch, paintSledge, paintStopLamp, paintStopLampLit, paintStopLight, paintSwapShelf } from '../art/quests/street'
import { turnsWith } from './backwards'
import { takeTurns } from './types'

/**
 * What the side quests leave in the village. None of it is there until somebody has asked you and you have said yes, and
 * what you chose is there for good. Where each thing is, and when, is the map's business: these only say what it looks like.
 */

type Paint = (frame: number) => HTMLCanvasElement
/** `broken` until the part is in. Then what you chose, or `mended` if you have not been asked yet. */
type Looks = Record<string, Paint>
/** How many pictures it goes round, and how long each is up. For anything that moves by itself. */
type Turns = Record<string, readonly [pictures: number, seconds: number]>

function thingOf(id: string): { quest: Quest, thing: QuestThing } {
  const quest = village.quests.list.find(({ things }) => things.some(thing => thing.id === id))!
  return { quest, thing: quest.things.find(thing => thing.id === id)! }
}

/** How far along the thing is: null when it is not on its map. */
export function stageOf(id: string): (save: Save) => string | null {
  const { quest, thing } = thingOf(id)
  return (save) => {
    if (!isShown(save, quest, thing))
      return null
    return thing.part && !isDone(village, save, thing.part) ? 'broken' : thing.part ? answerTo(save, quest.id) ?? 'mended' : 'plain'
  }
}

/** `look` for something that keeps still, `look/2` for the third picture of something that does not. */
function paintsOf(looks: Looks) {
  return (look: string) => {
    const [stage, frame = '0'] = look.split('/') as [string, string?]
    return looks[stage]!(Number(frame))
  }
}

/** The thing itself: broken, mended, and one look for each answer. */
function made(id: string, x: number, feet: number, looks: Looks, { turns = {}, ...more }: { turns?: Turns } & Partial<Sprite> = {}): Sprite {
  const stage = stageOf(id)
  const part = thingOf(id).thing.part!
  return {
    name: `quest-${id}`,
    x,
    feet,
    part,
    looks: paintsOf(looks),
    now: (moment) => {
      const look = stage(moment.save)
      const turn = look === null ? undefined : turns[look]
      return turn ? `${look}/${turnsWith(part, moment, ...turn)}` : look
    },
    ...more,
  }
}

/** There while you are still finding out: a wet box, a letter in the sand. */
function brought(id: string, x: number, feet: number, paint: () => HTMLCanvasElement, more: Partial<Sprite> = {}): Sprite {
  const stage = stageOf(id)
  return { name: `quest-${id}`, x, feet, looks: { plain: paint }, now: ({ save }) => stage(save), ...more }
}

/** What comes of one answer, somewhere near the thing. It goes if the part cracks, and is back when there is a new one, unless it `stays`. */
function comesOf(questId: string, answer: string, name: string, x: number, feet: number, paint: Paint, { turn, stays = false, ...more }: { turn?: readonly [number, number], stays?: boolean } & Partial<Sprite> = {}): Sprite {
  const quest = findQuest(village, questId)!
  const [part] = quest.steps.flatMap(step => step.kind === 'make' ? [step.part] : [])
  const isSo = (save: Save) => isOver(save, quest) && answerTo(save, questId) === answer && (stays || isDone(village, save, part!))
  return {
    name: `quest-${name}`,
    x,
    feet,
    ...(stays ? {} : { breaksWith: part }),
    looks: look => paint(Number(look)),
    now: (moment: Moment) => isSo(moment.save) ? String(turn ? takeTurns(moment, ...turn) : 0) : null,
    ...more,
  }
}

const SPRITES: Partial<Record<RoomId, Sprite[]>> = {
  cafe: [
    made('visitors-book', 187, 90, { broken: () => paintVisitorsBook('broken'), mended: () => paintVisitorsBook('mended'), visitor: () => paintVisitorsBook('visitor'), blank: () => paintVisitorsBook('blank') }),
    made('biscuit-trolley', 43, 47, { broken: () => paintBiscuitTrolley('broken'), cat: () => paintBiscuitTrolley('cat'), tram: () => paintBiscuitTrolley('tram') }),
  ],
  flats: [
    made('chess-set', 29, 143, { broken: () => paintChessSet('broken'), copy: () => paintChessSet('copy'), cat: () => paintChessSet('cat') }),
    made('second-drum', 192, 31, { broken: () => paintSecondDrum('broken'), mended: frame => paintSecondDrum('mended', frame), street: frame => paintSecondDrum('street', frame), wren: frame => paintSecondDrum('wren', frame) }, { turns: { mended: [6, 0.2], street: [12, 0.4], wren: [6, 0.4] } }),
  ],
  chandlery: [
    made('shop-bell', 87, 143, { broken: () => paintShopBell('broken'), hush: () => paintShopBell('hush'), tune: frame => paintShopBell('tune', frame) }, { turns: { tune: [2, 0.8] } }),
  ],
  street: [
    brought('box-of-books', 13, 159, paintBoxOfBooks),
    made('swap-shelf', 15, 159, { 'broken': () => paintSwapShelf(false), 'post-office': () => paintSwapShelf(true) }),
    made('swap-shelf-lane', 126, 109, { broken: () => paintLaneShelf(false), gate: () => paintLaneShelf(true) }),
    // Beside the sandcastle, and not under the deckchair, or there would be no way past it to the beach.
    brought('message-bottle', 156, 366, paintBottleOnSand),
    // A pixel behind the bus stop, so that it does not stand in front of the word.
    made('dark-stop', 588, 205, { broken: frame => paintStopLamp('broken', frame), bench: () => paintStopLamp('bench'), path: () => paintStopLamp('path') }, { turns: { broken: [4, 0.3] } }),
    { ...made('dark-stop', 588, 205, { broken: () => paintStopLampLit('broken'), bench: () => paintStopLampLit('bench'), path: () => paintStopLampLit('path') }), name: 'quest-stop-lamp-lit', isLit: true },
    comesOf('dark-stop', 'bench', 'lit-bench', 608, 207, paintLitBench, { stays: true }),
    comesOf('dark-stop', 'bench', 'bench-light', 572, 213, () => paintStopLight('bench'), { isLit: true }),
    comesOf('dark-stop', 'path', 'path-light', 602, 206, () => paintStopLight('path'), { isLit: true }),
    made('sledge', 432, 159, { broken: () => paintSledge('broken'), fast: () => paintSledge('fast'), steers: () => paintSledge('steers') }),
    made('ticket-punch', 522, 287, { broken: () => paintPunch('broken'), tram: () => paintPunch('tram'), lighthouse: () => paintPunch('lighthouse') }),
    comesOf('last-ticket', 'lighthouse', 'lit-leaves', 522, 287, paintLeavesLit, { turn: [3, 0.9], isLit: true }),
  ],
  harbour: [
    brought('gull-at-work', 272, 303, paintGullAtWork),
    made('chip-perch', 224, 303, { broken: () => paintPerch('broken'), owl: () => paintPerch('owl'), gull: frame => paintPerch('gull', frame === 1) }, { turns: { gull: [2, 1.6] } }),
    made('mags-bottle', 128, 283, { broken: () => paintBottle('broken'), mended: () => paintBottle('mended'), send: () => paintBottle('send'), keep: () => paintBottle('keep') }),
    brought('page-nine', 544, 159, paintPageNine),
    made('harbour-steps', 16, 271, { broken: () => paintSteps('broken'), waves: () => paintSteps('waves'), fish: () => paintSteps('fish') }, { layer: 'floor' }),
  ],
  station: [
    made('white-stones', 239, 321, { broken: () => paintPlatformLetters('broken'), hello: () => paintPlatformLetters('hello'), stay: () => paintPlatformLetters('stay') }, { mark: { x: 279, y: 291 } }),
    made('watch', 386, 169, { broken: () => paintWatch('broken'), mended: () => paintWatch('mended'), right: () => paintWatch('right'), early: () => paintWatch('early') }),
  ],
  allotments: [
    brought('humming-shed', 601, 129, paintEyes),
    made('owl-box', 512, 143, { broken: () => paintOwlBox('broken'), moor: () => paintOwlBox('moor'), bees: frame => paintOwlBox('bees', frame === 5) }, { turns: { bees: [6, 0.5] }, mark: { x: 526, y: 115 } }),
    brought('fitz-certificates', 140, 257, paintCertificates),
    made('judging-table', 388, 255, { broken: () => paintJudgingTable('broken'), fair: () => paintJudgingTable('fair'), inch: () => paintJudgingTable('inch') }),
  ],
  pier: [
    brought('toffee-tin', 853, 180, paintToffeeTin),
    made('organ-slot', 465, 132, { broken: () => paintOrganCards('broken'), slow: () => paintOrganCards('slow'), silly: () => paintOrganCards('silly') }),
  ],
  arcade: [
    made('dark-corner', 201, 47, { broken: () => paintDarkCorner('broken'), frightening: frame => paintDarkCorner('frightening', [0, 1, 3, 1][frame]), frightened: frame => paintDarkCorner('frightened', [0, 0, 1, 2][frame]) }, { turns: { frightening: [4, 0.5], frightened: [4, 0.7] } }),
    comesOf('ghosts-friend', 'frightening', 'ghost-glow', 201, 47, () => paintGhostGlow('frightening'), { isLit: true }),
    comesOf('ghosts-friend', 'frightened', 'ghost-glow-too', 201, 47, () => paintGhostGlow('frightened'), { isLit: true }),
  ],
  dome: [
    // In front of the jug, with whatever is in it looking over the top.
    made('postcard-drawer', 0, 113.1, { 'broken': () => paintPostcardRack('broken'), 'in-order': () => paintPostcardRack('in-order'), 'on-the-wall': () => paintPostcardRack('on-the-wall') }, { at: () => ({ x: 0, y: -26.1 }) }),
    comesOf('postcards', 'on-the-wall', 'postcard-wall', 12, -12, paintPostcardWall, { layer: 'floor', stays: true }),
  ],
}

/** The same places, with what the side quests leave in them. */
export function withQuestSprites(places: Record<RoomId, Place>): Record<RoomId, Place> {
  return Object.fromEntries(Object.entries(places).map(([id, place]) => {
    const own = SPRITES[id as RoomId]
    return [id, own ? { ...place, sprites: [...place.sprites, ...own] } : place]
  })) as Record<RoomId, Place>
}
