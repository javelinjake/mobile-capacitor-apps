import type { Save, Tile } from '@ld/little-fixing-core'
import type { Tone } from '../art/kit/colours'
import type { Drawers } from '../art/works/pattern-room'
import type { Sprite } from './types'
import { hasGotRound, isThere, rooms } from '@ld/little-fixing-core'
import { paintSteam } from '../art/kit/cookery'
import { paintSettee } from '../art/kit/furniture'
import { floorLampLit, paintFloorLamp } from '../art/kit/lamps'
import { gearOnFloor } from '../art/kit/lens'
import { paintTrolley } from '../art/kit/machines'
import { paintBoxes, paintCrate, paintHousePlant } from '../art/kit/small-things'
import { paintBicycle } from '../art/kit/street-things'
import { rug } from '../art/kit/ways'
import { picture, TEAL } from '../art/paint'
import { LOADS, paintBelt, paintCage, paintHatch, paintLittleTruck, paintLoad, paintSheets } from '../art/works/belt'
import { paintBigUrn, paintCanteenCounter, paintLongBench, paintLongTable, paintSitting, paintTrays } from '../art/works/canteen'
import { paintNameBoard, paintNameLit, paintOldGear } from '../art/works/iron'
import { paintLadder, paintPendant, paintPendantLit, paintSkyBeam } from '../art/works/lamps'
import { paintBucket, paintChalks, paintCrates, paintDeckchair, paintFireBuckets, paintHooks, paintPressBench, paintPuddle, paintRain, paintSunSquare } from '../art/works/odds'
import { paintDoorDay, paintDrawers, paintDrawingBoard, paintHillDoor, paintPinnedUp, paintRolls } from '../art/works/pattern-room'
import { BELT, CANTEEN, CHALK, GEAR, HILL_DOOR, INNER, PASSAGE, SKYLIGHT, TOP, TRUCK } from '../art/works/shape'
import { paintLandlord, paintSkylight } from '../art/works/windows'
import { goesTheOtherWay } from './backwards'
import { takeTurns, untilMended } from './types'
import { hasBay, isIn, windowsAt } from './works-light'

/** Everything in Unit 4 that is not a printer: the pattern room, the hall, the canteen and the belt. */

/** The lamp hangs 48 tall and 22 wide. You are about 14 by 26, standing on the bottom of your tile. */
function isUnderLamp({ x, y }: Tile, lampX: number, lampY: number) {
  return Math.abs(x * 16 + 8 - lampX) < 18 && y * 16 + 16 > lampY - 20 && y * 16 - 10 < lampY
}

/** A lamp on a long flex, lit once `when` is so. `x` is its middle and `y` the bottom of it. It fades while you are behind it. */
function pendant(name: string, tone: Tone, x: number, y: number, when: (save: Save) => boolean): Sprite[] {
  const alpha: Sprite['alpha'] = ({ you }) => isUnderLamp(you, x, y) ? 0.35 : 1
  return [
    { name, sheet: `pendant-${tone}`, layer: 'over', x: x - 11, feet: y, looks: { plain: () => paintPendant(tone) }, alpha },
    { name: `${name}-lit`, sheet: 'pendant-lit', isLit: true, x: x - 11, feet: y, looks: { on: paintPendantLit }, now: ({ save }) => when(save) ? 'on' : null, alpha },
  ]
}

/** There only while something is so. */
const whileIt = (test: (save: Save) => boolean) => ({ save }: { save: Save }) => test(save) ? 'plain' : null

const drawersLook = (save: Save): Drawers => isIn('pattern-drawer-pulls')(save) ? 'mended' : save.asked.includes('pattern-drawer-pulls') ? 'forked' : 'broken'

const patternRoom: Sprite[] = [
  { name: 'pinned-up', layer: 'floor', x: 1, feet: TOP + 47, looks: { plain: paintPinnedUp }, now: whileIt(hasGotRound('pattern-drawer-pulls')) },
  { name: 'pattern-drawer-pulls', part: 'pattern-drawer-pulls', x: 17, feet: 14, looks: look => paintDrawers(look as Drawers), now: ({ save }) => drawersLook(save) },
  { name: 'telescope-focus-knob', part: 'telescope-focus-knob', x: HILL_DOOR.x, feet: 12, looks: { broken: () => paintHillDoor(false), mended: () => paintHillDoor(true), cracked: () => paintHillDoor(true, true) }, now: untilMended('telescope-focus-knob'), cracked: () => 'cracked' },
  { name: 'door-day', layer: 'floor', x: HILL_DOOR.x - 8, feet: 34, looks: { plain: paintDoorDay }, now: whileIt(isIn('telescope-focus-knob')), alpha: ({ save }) => windowsAt(save) === 'night' ? 0.3 : 0.9 },
  { name: 'rolls', x: 146, feet: 16, looks: { plain: paintRolls } },
  { name: 'drawing-board', x: 15, feet: 80, looks: { empty: () => paintDrawingBoard(false), used: () => paintDrawingBoard(true) }, now: ({ save }) => hasGotRound('pattern-drawer-pulls')(save) ? 'used' : 'empty' },
]

/** Sunita opens up the day you mend her urn, and everybody else comes the day after. */
const isOpen = isIn('canteen-urn-tap')
const hasReopened = hasGotRound('canteen-urn-tap')

const isUnderName = ({ x, y }: Tile) => y >= 7 && y <= 9 && (x === 6 || x === 7)

const hall: Sprite[] = [
  // Half there while you walk in under it, or it would hide you.
  { name: 'name-board', x: INNER.gap.x - 56, feet: INNER.y + INNER.tall, looks: { plain: paintNameBoard }, alpha: ({ you }) => isUnderName(you) ? 0.45 : 1 },
  { name: 'name-lit', isLit: true, x: INNER.gap.x - 56, feet: INNER.y + INNER.tall, looks: { plain: paintNameLit }, now: whileIt(hasBay[0]), alpha: ({ you }) => isUnderName(you) ? 0.45 : 1 },
  { name: 'coat-hooks', layer: 'floor', x: 136, feet: 158, looks: { empty: () => paintHooks(false), full: () => paintHooks(true) }, now: ({ save }) => hasReopened(save) ? 'full' : 'empty' },
  { name: 'old-gear', x: GEAR.x - 36, feet: GEAR.feet, looks: { plain: paintOldGear } },
  { name: 'bicycle', x: 6, feet: 177, looks: { plain: () => paintBicycle(TEAL) }, now: whileIt(hasGotRound('belt-roller')) },
  { name: 'press-bench', x: 0, feet: 272, looks: { gap: () => paintPressBench(false), press: () => paintPressBench(true) }, now: ({ save }) => save.seen.includes('dov-gives-back') ? 'press' : 'gap' },
  { name: 'crates', x: 0, feet: 368, looks: { plain: paintCrates } },
  { name: 'fire-buckets', x: 191, feet: 352, looks: { plain: paintFireBuckets } },
  ...pendant('hall-lamp', 'teal', GEAR.x, 206, () => true),
]

const isLeaking = (save: Save) => !isIn('skylight-catch')(save)

const passage: Sprite[] = [
  { name: 'skylight-catch', part: 'skylight-catch', layer: 'floor', x: SKYLIGHT.x - 2, feet: SKYLIGHT.y + 44, looks: { broken: () => paintSkylight(false), mended: () => paintSkylight(true) }, now: untilMended('skylight-catch') },
  {
    name: 'landlord',
    breaksWith: 'skylight-catch',
    layer: 'floor',
    x: SKYLIGHT.x + 24,
    feet: SKYLIGHT.y + 18,
    looks: { down: () => paintLandlord('down'), round: () => paintLandlord('round') },
    now: moment => isLeaking(moment.save) ? takeTurns(moment, 5, 1.1) === 3 ? 'round' : 'down' : null,
  },
  { name: 'ladder', x: PASSAGE.x + 16, feet: 14, looks: { plain: paintLadder } },
  { name: 'puddle', layer: 'floor', x: PASSAGE.x + 2, feet: 108, looks: { plain: paintPuddle }, now: whileIt(isLeaking) },
  { name: 'rain', layer: 'over', x: PASSAGE.x + 4, feet: 98, looks: look => paintRain(Number(look)), now: moment => isLeaking(moment.save) ? String(takeTurns(moment, 4, 0.09)) : null },
  ...[{ x: 177, feet: 81 }, { x: 208, feet: 112 }].map(({ x, feet }, index): Sprite => ({
    name: `bucket-${index}`,
    sheet: 'bucket',
    x,
    feet,
    looks: { still: () => paintBucket(false), splash: () => paintBucket(true) },
    now: moment => isLeaking(moment.save) ? takeTurns({ ...moment, now: moment.now + index * 0.7 }, 4, 0.35) === 1 ? 'splash' : 'still' : null,
  })),
  { name: 'sun-square', layer: 'floor', x: PASSAGE.x - 6, feet: 112, looks: { plain: paintSunSquare }, now: whileIt(isIn('skylight-catch')), alpha: ({ save }) => windowsAt(save) === 'night' ? 0.25 : 0.7 },
  { name: 'sky-beam', isLit: true, x: PASSAGE.x + 2, feet: TOP + 188, looks: { plain: paintSkyBeam }, now: whileIt(isIn('skylight-catch')) },
  { name: 'deckchair', x: 174, feet: 81, looks: { plain: paintDeckchair }, now: whileIt(hasGotRound('skylight-catch')) },
]

/** Between ten and half past three there is somebody in every seat Sunita could count. */
const isServing = (save: Save) => hasReopened(save) && save.minute >= 600 && save.minute < 930

/** Eleven of them: three and three at the first table, three and two at the second, and whoever faces you at one has their back to you at the other. */
const sitters = CANTEEN.tables.flatMap((x, table) => [false, true].flatMap(isBack =>
  Array.from({ length: isBack && table === 1 ? 2 : 3 }, (_, seat) => ({ isBack, x: x + 4 + seat * 21 + (isBack ? 4 : 0), visitor: seat + (isBack === (table === 0) ? 3 : 0) }))))

const canteen: Sprite[] = [
  { name: 'counter', x: CANTEEN.x + 32, feet: CANTEEN.floor + 15, looks: { shut: () => paintCanteenCounter(false), open: () => paintCanteenCounter(true) }, now: ({ save }) => isOpen(save) ? 'open' : 'shut' },
  { name: 'canteen-urn-tap', part: 'canteen-urn-tap', x: CANTEEN.x + 36, feet: CANTEEN.floor + 15.2, at: () => ({ x: 0, y: -27 }), looks: { broken: () => paintBigUrn(false), mended: () => paintBigUrn(true) }, now: untilMended('canteen-urn-tap') },
  { name: 'urn-steam', layer: 'over', x: CANTEEN.x + 46, feet: 221, looks: look => paintSteam(Number(look)), now: moment => isOpen(moment.save) ? String(takeTurns(moment, 2, 0.6)) : null },
  { name: 'trays', x: 400, feet: 287, looks: { empty: () => paintTrays(false), full: () => paintTrays(true) }, now: ({ save }) => isOpen(save) ? 'full' : 'empty' },
  { name: 'plant', x: 463, feet: 287, looks: { plain: () => paintHousePlant('tall', 'teal') } },
  ...CANTEEN.tables.flatMap((x, table): Sprite[] => [
    { name: `bench-back-${table}`, sheet: 'long-bench', x: x + 3, feet: 321, looks: { plain: paintLongBench } },
    { name: `table-${table}`, x, feet: 345, looks: { dusty: () => paintLongTable('dusty', table === 1), laid: () => paintLongTable('laid', table === 1) }, now: ({ save }) => hasReopened(save) ? 'laid' : 'dusty' },
    { name: `bench-front-${table}`, sheet: 'long-bench', x: x + 3, feet: 354, looks: { plain: paintLongBench } },
  ]),
  // Between the tables, and not over anybody's tea.
  ...[272, 368, 464].flatMap((x, lamp) => pendant(`canteen-lamp-${lamp}`, 'yellow', x, 316, isOpen)),
  ...sitters.map(({ isBack, x, visitor }, index): Sprite => ({
    name: `sitter-${index}`,
    x,
    feet: isBack ? 350 : 322,
    // Up on the bench.
    at: () => ({ x: 0, y: isBack ? -4 : -6 }),
    looks: look => paintSitting(visitor, isBack, look as 'still' | 'sip'),
    now: moment => isServing(moment.save) ? takeTurns({ ...moment, now: moment.now + index * 2.3 }, 7, 0.9) === 2 ? 'sip' : 'still' : null,
  })),
]

const isMoving = isIn('belt-roller')
/** From the hatch to the cage, in art pixels, and how fast the belt goes. */
const RUN = { from: 736, to: 556, speed: 13 }
const isLunch = ({ minute }: Save) => minute >= 780 && minute < 840

const belt: Sprite[] = [
  {
    name: 'belt-roller',
    part: 'belt-roller',
    x: BELT.x,
    feet: BELT.feet,
    looks: look => paintBelt(look !== 'broken', look === 'mended-1' ? 1 : 0),
    now: moment => isMoving(moment.save) ? `mended-${takeTurns(moment, 2, 0.22)}` : 'broken',
  },
  { name: 'hatch', x: 735, feet: BELT.feet + 0.6, looks: { plain: paintHatch } },
  { name: 'cage', x: 527, feet: BELT.feet + 0.6, looks: { empty: () => paintCage(false), full: () => paintCage(true) }, now: ({ save }) => isMoving(save) ? 'full' : 'empty' },
  { name: 'test-sandwich', breaksWith: 'belt-roller', x: 606, feet: BELT.feet + 0.2, at: () => ({ x: 0, y: -18 }), looks: { plain: () => paintLoad('sandwich') }, now: ({ save }) => isMoving(save) ? null : 'plain' },
  ...LOADS.map((load, index): Sprite => ({
    name: `load-${index}`,
    sheet: 'load',
    breaksWith: 'belt-roller',
    x: 0,
    feet: BELT.feet + 0.3,
    looks: { big: () => paintLoad('big'), small: () => paintLoad('small'), packed: () => paintLoad('packed'), sandwich: () => paintLoad('sandwich') },
    now: ({ save }) => !isMoving(save) ? null : index === 1 && isLunch(save) ? 'sandwich' : load,
    at: ({ now, isCalm, save }) => {
      const long = RUN.from - RUN.to
      const along = ((isCalm ? 0 : now * RUN.speed) + index * long / LOADS.length) % long
      return { x: Math.round(goesTheOtherWay('belt-roller', save) ? RUN.to + along : RUN.from - along), y: -17 }
    },
  })),
  ...pendant('belt-lamp-0', 'coral', BELT.x + 50, 236, isMoving),
  ...pendant('belt-lamp-1', 'coral', BELT.x + 160, 236, isMoving),
  { name: 'dust-sheets', x: 686, feet: 352, looks: { plain: paintSheets } },
  { name: 'truck', x: TRUCK.x, feet: TRUCK.feet, looks: { empty: () => paintLittleTruck(false), full: () => paintLittleTruck(true) }, now: ({ save }) => hasGotRound('belt-roller')(save) ? 'full' : 'empty' },
  { name: 'trolley', x: 607, feet: 352, looks: { plain: paintTrolley } },
  { name: 'trolley-load', x: 610, feet: 352.1, at: () => ({ x: 0, y: -12 }), looks: { plain: paintBoxes }, now: whileIt(isMoving) },
  // The cat has the best one.
  { name: 'crate', x: 526, feet: 352, looks: { plain: paintCrate } },
]

/** Ida chalks it on the floor of the second bay once she has asked for it. The map knows when. */
const isChalked = (save: Save) => isThere(save, rooms.works.things.find(({ id }) => id === 'chalks')!)

const bayThings: Sprite[] = [
  {
    name: 'chalk-gear',
    layer: 'floor',
    x: CHALK.x,
    feet: CHALK.y + 74,
    looks: look => picture(80, 74, brush => gearOnFloor(brush, 0, 0, Number(look))),
    // Ida colours in each piece as it goes up the lighthouse.
    now: ({ save }) => isChalked(save) ? String(save.fitted['lens-gear']?.pieces ?? 0) : null,
  },
  { name: 'chalks', x: 576, feet: 143, looks: { plain: paintChalks }, now: whileIt(isChalked) },
  // Somewhere to sit and watch them all go: a rug, a lamp and the chair.
  { name: 'bay-rug', layer: 'floor', x: 664, feet: 148, looks: { plain: () => picture(72, 38, brush => rug(brush, 0, 0, 72, 38, { tone: 'teal' })) }, now: whileIt(hasBay[2]) },
  { name: 'bay-lamp', x: 672, feet: 127, looks: { plain: () => paintFloorLamp({ tone: 'yellow' }) }, now: whileIt(hasBay[2]) },
  { name: 'bay-lamp-lit', isLit: true, x: 672, feet: 127, looks: { plain: () => picture(16, 43, brush => floorLampLit(brush, 0, 0)) }, now: whileIt(hasBay[2]) },
  { name: 'armchair', x: 688, feet: 128, looks: { plain: () => paintSettee({ tone: 'coral', cushion: 'yellow' }) }, now: whileIt(hasBay[2]) },
]

export const roomSprites: Sprite[] = [...patternRoom, ...hall, ...passage, ...canteen, ...belt, ...bayThings]
