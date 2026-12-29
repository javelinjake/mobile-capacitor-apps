import type { PlateKind } from './printers'
import type { FinishId, GameId, Lean, Mistake, Print, Printer, Save, SkillId, Village, Won } from './types'
import { ODD_TIN } from '../daily/numbers'
import { readPostcard } from './away'
import { TUBS } from './beach'
import { madeForADay } from './big-day-set-ups'
import { bigDays } from './big-days'
import { parcelOf } from './boxes'
import { drawingsOwed } from './drawings-owed'
import { gifts } from './far-gifts'
import { readCopy } from './finishes'
import { everyPart } from './items'
import { isKnownLetter } from './letters'
import { tidyOdd } from './odd-cards'
import { findPiece } from './plan-list'
import { tidyPlans } from './plans'
import { BENCHES, jobWithout } from './printers'
import { letGoOfTheGone, partsToCome, tidyQuests } from './quests'
import { farPlace } from './sending'

/** What each field of a stored save has to look like. Kept apart from `save.ts`, which says what to do about it. */

type Check = (value: unknown) => boolean

const isText: Check = value => typeof value === 'string'
const isYesOrNo: Check = value => typeof value === 'boolean'
const isNumber: Check = value => Number.isFinite(value)
const isCount: Check = value => Number.isInteger(value) && (value as number) >= 0
const isAmount: Check = value => isNumber(value) && (value as number) >= 0
const isMore: Check = value => isNumber(value) && (value as number) > 0
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const oneOf = (choices: readonly unknown[]): Check => value => choices.includes(value)
const listOf = (check: Check): Check => value => Array.isArray(value) && value.every(check)
const recordOf = (check: Check): Check => value => isObject(value) && Object.values(value).every(check)
const keyedBy = (keys: readonly string[], check: Check): Check => value => recordOf(check)(value) && Object.keys(value as object).every(key => keys.includes(key))
const maybe = (check: Check): Check => value => value === undefined || check(value)
const shapeOf = (checks: Record<string, Check>): Check => value => isObject(value) && Object.entries(checks).every(([field, check]) => check(value[field]))

/**
 * Every name there is of one kind. TypeScript will not have one left out, or one the game does not know. A new finish, skill
 * or game that was forgotten here would have turned away the village of everybody who had one.
 */
const all = <Name extends string>(names: Record<Name, true>) => Object.keys(names) as Name[]

const NO_PLASTIC: Save['spools'] = { PLA: 0, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 }
const NO_FINISH: Save['finishes'] = { silk: 0, wood: 0, glow: 0, beach: 0 }
const FINISHES = Object.keys(NO_FINISH) as FinishId[]
const SKILLS = all<SkillId>({ layer: true, fit: true, plate: true, way: true, shape: true, gears: true })
const MISTAKES = all<Mistake>({ 'too-tight': true, 'too-loose': true, 'snapped': true, 'sticks-out': true, 'backwards': true })
const GAMES = all<GameId>({ 'hook-a-duck': true, 'claw': true })
const LEANS = all<Lean>({ left: true, level: true, right: true })
const WINS = all<Won>({ duck: true, egg: true, finish: true, card: true, nothing: true })
const PLATES = all<PlateKind>({ small: true, large: true })
const PRINTERS = all<Printer['kind']>({ small: true, large: true, travelling: true })
/** What a line of the evening's list is about. */
const DEEDS = all<Save['today'][number]['what']>({ mended: true, posted: true, stall: true, window: true, card: true, bought: true })

export function checksFor(village: Village): Record<keyof Save, Check> {
  const isPlastic = oneOf(village.plastics.map(({ id }) => id))
  const isArea = oneOf(village.areas.map(({ id }) => id))
  const isPlasticCount: Check = value => recordOf(isCount)(value) && Object.keys(value as object).every(isPlastic)
  const cameOut = { isNeat: maybe(oneOf([true])), mistake: maybe(oneOf(MISTAKES)) }
  const print = { part: isText, plastic: isPlastic, for: maybe(isText), bench: maybe(oneOf(BENCHES)), printer: maybe(isText), skills: maybe(listOf(oneOf(SKILLS))), ...cameOut, hasProps: maybe(oneOf([true])), finish: maybe(oneOf(FINISHES)), isLumpy: maybe(oneOf([true])) }
  const isPrint = shapeOf(print)
  const isSettled: Check = value => isObject(value) && Object.entries(value).every(([what, how]) => what === 'tall' ? isCount(how) : keyedBy(SKILLS, oneOf(['neat', 'fine', ...MISTAKES]))({ [what]: how }))
  const isBlock: Check = value => listOf(isMore)(value) && (value as number[]).length === 3
  const spot = { x: isCount, y: isCount, block: isBlock }
  const isRun: Check = value => listOf(Number.isInteger as Check)(value) && (value as number[]).length === 2
  const isJob = shapeOf({ ...print, left: isMore, takes: isMore, plate: maybe(listOf(shapeOf({ ...spot, print: isPrint }))) })

  return {
    version: isCount,
    seed: isNumber,
    day: value => isCount(value) && (value as number) >= 1,
    minute: isAmount,
    cash: isAmount,
    open: listOf(isArea),
    hasTicket: isYesOrNo,
    place: oneOf(village.places.map(({ id }) => id)),
    asked: listOf(isText),
    measured: listOf(isText),
    found: listOf(isText),
    fitted: recordOf(shapeOf({ day: isCount, plastic: isPlastic, pieces: isCount, ...cameOut, isSteady: maybe(oneOf([true])) })),
    lastFitted: recordOf(isCount),
    cracks: listOf(shapeOf({ part: isText, day: isCount, since: maybe(isCount) })),
    printers: listOf(shapeOf({ id: isText, kind: oneOf(PRINTERS), isNew: maybe(oneOf([true])), job: value => value === null || isJob(value) })),
    spools: isPlasticCount,
    shelf: listOf(isPrint),
    carrying: listOf(isPrint),
    canCarry: value => isCount(value) && (value as number) >= 1,
    gear: listOf(oneOf(village.gear.map(({ id }) => id))),
    boxes: listOf(shapeOf({ id: isText, plastic: isPlastic, isLarge: maybe(oneOf([true])), pieces: listOf(shapeOf({ item: isText, price: isAmount, isDone: isYesOrNo })), day: isCount, note: isCount, isNeat: maybe(oneOf([true])) })),
    nextBox: isCount,
    plates: listOf(shapeOf({ id: isText, kind: oneOf(PLATES), plastic: isPlastic, finish: maybe(oneOf(FINISHES)), things: listOf(shapeOf({ item: isText, for: maybe(isText), ...spot })) })),
    stock: recordOf(isCount),
    keptBack: listOf(isText),
    friends: listOf(isText),
    lastStall: isCount,
    today: listOf(shapeOf({ what: oneOf(DEEDS), name: maybe(isText), count: isCount, money: isNumber })),
    seen: listOf(isText),
    heard: recordOf(listOf(isCount)),
    skills: keyedBy(SKILLS, isCount),
    settled: recordOf(isSettled),
    deliveries: listOf(shapeOf({ id: isText, day: isCount, minute: maybe(isCount), spools: isPlasticCount, finishes: maybe(keyedBy(FINISHES, isCount)) })),
    finishes: keyedBy(FINISHES, isCount),
    stamps: isCount,
    quests: recordOf(shapeOf({ step: isCount, day: isCount, answer: maybe(isText), nos: maybe(isCount) })),
    presents: recordOf(isCount),
    giving: shapeOf({ underArm: value => value === null || isText(value), heard: listOf(isText), tried: recordOf(listOf(isText)) }),
    rewards: listOf(isText),
    designs: listOf(isText),
    finds: recordOf(isCount),
    beach: shapeOf({ day: isCount, taken: listOf(isText), bits: isCount, tubs: maybe(listOf(oneOf(TUBS))), wound: maybe(isCount), lumpy: maybe(isCount) }),
    apart: shapeOf({ taken: listOf(isText), underArm: listOf(isText), off: listOf(isText), done: listOf(isText), kerbDay: isCount, skipDay: isCount, jar: isCount }),
    homeShelf: listOf(value => value === null || isText(value)),
    patsWindow: listOf(value => value === null || isText(value)),
    cards: listOf(shapeOf({ id: isText, who: isText, item: isText, count: isCount, finish: maybe(oneOf(FINISHES)), day: isCount, pays: isAmount, note: isCount })),
    cardsDone: isCount,
    odd: recordOf(shapeOf({ day: isCount, answer: isText })),
    bigDays: recordOf(shapeOf({ year: isCount, went: maybe(isText), place: maybe(isCount), answer: maybe(isText), isGoing: maybe(oneOf([true])), isOver: maybe(oneOf([true])), bookmark: maybe(isText), heard: maybe(isCount), recalled: maybe(isCount), told: maybe(shapeOf({ year: isCount, who: listOf(isText) })), said: maybe(recordOf(listOf(isText))), made: maybe(shapeOf({ year: isCount, item: isText })) })),
    lantern: value => typeof value === 'string' && /^(?:[0-3]{100})?$/.test(value),
    plans: recordOf(shapeOf({ money: isAmount, prints: isCount, made: maybe(recordOf(isCount)), choice: maybe(isText), turn: maybe(isText), day: maybe(isCount) })),
    letters: listOf(shapeOf({ id: isText, day: isCount, isRead: maybe(oneOf([true])) })),
    posted: listOf(shapeOf({ card: isText, day: isCount })),
    sent: listOf(shapeOf({ place: isText, day: isCount, spools: listOf(isPlastic) })),
    small: shapeOf({ id: value => value === null || isText(value), day: isCount, got: listOf(isCount), since: isCount, came: recordOf(isCount), done: recordOf(isCount) }),
    flashes: shapeOf({ letters: isText, said: recordOf(shapeOf({ day: isCount, answer: isText })) }),
    daily: shapeOf({ count: isCount, done: maybe(listOf(isRun)) }),
    book: shapeOf({ counted: isCount, day: isCount }),
    goes: keyedBy(GAMES, shapeOf({ day: isCount, tries: isCount, won: maybe(oneOf(WINS)) })),
    wire: value => value === null || isText(value),
    leans: oneOf(LEANS),
  }
}

/** Lets go of anything about a part this version of the game does not have, or that has gone off for good, and counts a plastic it was not told of as none. */
export function tidy(village: Village, save: Save): Save {
  const isPart = (id: string) => everyPart(village).some(part => part.id === id)
  const isItem = (id: string) => isPart(id) || id === ODD_TIN.id || [...village.everyday, ...village.designs, ...gifts].some(item => item.id === id) || madeForADay(id) !== null
  // A piece of a plan is on a printer or a plate, and never anywhere else.
  const isPrintable = (id: string) => isItem(id) || findPiece(id) !== undefined
  const isKnown = ({ part }: Print) => isItem(part)
  const isCopy = (key: string) => {
    const { item, finish } = readCopy(key)
    return isItem(item) && (finish === undefined || FINISHES.includes(finish))
  }
  const keep = <T>(record: Record<string, T>, test: (id: string) => boolean) => Object.fromEntries(Object.entries(record).filter(([id]) => test(id)))
  const quests = tidyQuests(village, save)
  const toCome = partsToCome(village, quests)
  const isJob = (id: string) => isPart(id) && !toCome.includes(id)
  return withParcels(letGoOfTheGone(village, {
    ...save,
    asked: save.asked.filter(isJob),
    measured: save.measured.filter(isJob),
    found: save.found.filter(isPart),
    fitted: keep(save.fitted, isJob),
    cracks: save.cracks.filter(({ part }) => isJob(part)),
    printers: save.printers.map(printer => printer.job ? { ...printer, job: jobWithout(printer.job, ({ part }) => isPrintable(part)) } : printer),
    spools: { ...NO_PLASTIC, ...save.spools },
    shelf: save.shelf.filter(isKnown),
    carrying: save.carrying.filter(isKnown),
    boxes: save.boxes.map(box => ({ ...box, pieces: box.pieces.filter(({ item }) => isItem(item)) })).filter(({ pieces }) => pieces.length > 0),
    // A repair on a plate is as much in the notebook as one that is asked for, so it goes the same way when it has not come round yet.
    plates: save.plates.map(plate => ({ ...plate, things: plate.things.filter(({ item, for: whoFor }) => whoFor ? isPrintable(item) : isJob(item)) })).filter(({ things }) => things.length > 0),
    stock: keep(save.stock, isCopy),
    keptBack: save.keptBack.filter(isCopy),
    giving: { ...save.giving, underArm: save.giving.underArm !== null && isCopy(save.giving.underArm) ? save.giving.underArm : null },
    designs: [...save.designs, ...drawingsOwed(village, save)],
    friends: save.friends.filter(isItem),
    settled: keep(save.settled, isPart),
    quests,
    finishes: { ...NO_FINISH, ...save.finishes },
    homeShelf: save.homeShelf.map(key => key !== null && isCopy(key) ? key : null),
    patsWindow: save.patsWindow.map(key => key !== null && isCopy(key) ? key : null),
    cards: save.cards.filter(({ item }) => isItem(item)),
    plans: tidyPlans(save),
    odd: tidyOdd(save.odd),
    letters: save.letters.filter(({ id }) => isKnownLetter(id)),
    posted: save.posted.filter(({ card }) => readPostcard(card) !== null),
    sent: save.sent.filter(({ place }) => farPlace(place) !== undefined),
    // One stored before anybody could do a puzzle had only a date in it.
    daily: { count: save.daily.count, done: save.daily.done ?? [] },
    bigDays: tidyBigDays(save),
    // It is not plugged into a printer that is not there. You choose another one, the next time you are at one.
    wire: save.printers.some(({ id }) => id === save.wire) ? save.wire : null,
  }))
}

/** A box that was only waiting for something the game has since let go of is ready, and one with everything in it is never without its parcel. */
function withParcels(save: Save): Save {
  const isOut = (id: string) => [...save.shelf, ...save.carrying].some(print => print.for === id)
  const ready = save.boxes.filter(({ id, pieces }) => pieces.every(({ isDone }) => isDone) && !isOut(id))
  return ready.length > 0 ? { ...save, shelf: [...save.shelf, ...ready.map(parcelOf)] } : save
}

/** Only the big days there are, and nothing printed for one that nobody could carry to it. */
function tidyBigDays(save: Save): Save['bigDays'] {
  const known = Object.entries(save.bigDays).filter(([day]) => bigDays.some(({ id }) => id === day))
  return Object.fromEntries(known.map(([id, { made, ...soFar }]) => [id, made && madeForADay(made.item)?.day === id ? { ...soFar, made } : soFar]))
}
