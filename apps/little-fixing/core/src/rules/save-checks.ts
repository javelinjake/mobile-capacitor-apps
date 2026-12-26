import type { Print, Save, Village } from './types'
import { madeForADay } from './big-day-set-ups'
import { bigDays } from './big-days'
import { readCopy } from './finishes'
import { everyPart } from './items'
import { BENCHES } from './printing'
import { partsToCome, tidyQuests } from './quests'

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

const FINISHES = ['silk', 'wood', 'glow', 'beach']
const SKILLS = ['layer', 'fit', 'plate', 'way', 'shape', 'gears']
const MISTAKES = ['too-tight', 'too-loose', 'snapped', 'sticks-out']
const NO_PLASTIC: Save['spools'] = { PLA: 0, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 }
const NO_FINISH: Save['finishes'] = { silk: 0, wood: 0, glow: 0, beach: 0 }

export function checksFor(village: Village): Record<keyof Save, Check> {
  const isPlastic = oneOf(village.plastics.map(({ id }) => id))
  const isArea = oneOf(village.areas.map(({ id }) => id))
  const isPlasticCount: Check = value => recordOf(isCount)(value) && Object.keys(value as object).every(isPlastic)
  const cameOut = { isNeat: maybe(oneOf([true])), mistake: maybe(oneOf(MISTAKES)) }
  const print = { part: isText, plastic: isPlastic, for: maybe(isText), bench: maybe(oneOf(BENCHES)), printer: maybe(isText), skills: maybe(listOf(oneOf(SKILLS))), ...cameOut, finish: maybe(oneOf(FINISHES)) }
  const isPrint = shapeOf(print)
  const isJob = shapeOf({ ...print, left: isMore, takes: isMore })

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
    fitted: recordOf(shapeOf({ day: isCount, plastic: isPlastic, pieces: isCount, ...cameOut })),
    lastFitted: recordOf(isCount),
    cracks: listOf(shapeOf({ part: isText, day: isCount, since: maybe(isCount) })),
    printers: listOf(shapeOf({ id: isText, kind: oneOf(['small', 'large', 'travelling']), isNew: maybe(oneOf([true])), job: value => value === null || isJob(value) })),
    spools: isPlasticCount,
    shelf: listOf(isPrint),
    carrying: listOf(isPrint),
    canCarry: value => isCount(value) && (value as number) >= 1,
    gear: listOf(oneOf(village.gear.map(({ id }) => id))),
    orders: listOf(shapeOf({ id: isText, item: isText, price: isAmount, note: isCount })),
    nextOrder: isCount,
    stock: recordOf(isCount),
    friends: listOf(isText),
    lastStall: isCount,
    today: listOf(shapeOf({ what: oneOf(['mended', 'posted', 'stall', 'bought']), name: maybe(isText), count: isCount, money: isNumber })),
    seen: listOf(isText),
    skills: keyedBy(SKILLS, isCount),
    settled: recordOf(keyedBy(SKILLS, oneOf(['neat', 'fine', ...MISTAKES]))),
    deliveries: listOf(shapeOf({ id: isText, day: isCount, minute: maybe(isCount), spools: isPlasticCount, finishes: maybe(keyedBy(FINISHES, isCount)) })),
    finishes: keyedBy(FINISHES, isCount),
    stamps: isCount,
    quests: recordOf(shapeOf({ step: isCount, day: isCount, answer: maybe(isText) })),
    presents: recordOf(isCount),
    rewards: listOf(isText),
    designs: listOf(isText),
    finds: recordOf(isCount),
    beach: shapeOf({ day: isCount, taken: listOf(isText), bits: isCount }),
    homeShelf: listOf(value => value === null || isText(value)),
    cards: listOf(shapeOf({ id: isText, who: isText, item: isText, count: isCount, finish: maybe(oneOf(FINISHES)), day: isCount, pays: isAmount, note: isCount })),
    bigDays: recordOf(shapeOf({ year: isCount, went: maybe(isText), place: maybe(isCount), answer: maybe(isText), isGoing: maybe(oneOf([true])), isOver: maybe(oneOf([true])), bookmark: maybe(isText), heard: maybe(isCount), made: maybe(shapeOf({ year: isCount, item: isText })) })),
    lantern: isText,
    plans: recordOf(shapeOf({ money: isAmount, prints: isCount, day: maybe(isCount) })),
    letters: listOf(shapeOf({ id: isText, day: isCount, isRead: maybe(oneOf([true])) })),
    daily: shapeOf({ date: isText, count: isCount }),
  }
}

/** Lets go of anything about a part this version of the game does not have, and counts a plastic it was not told of as none. */
export function tidy(village: Village, save: Save): Save {
  const isPart = (id: string) => everyPart(village).some(part => part.id === id)
  const isItem = (id: string) => isPart(id) || village.everyday.some(item => item.id === id) || madeForADay(id) !== null
  const isKnown = ({ part }: Print) => isItem(part)
  const isCopy = (key: string) => {
    const { item, finish } = readCopy(key)
    return isItem(item) && (finish === undefined || FINISHES.includes(finish))
  }
  const keep = <T>(record: Record<string, T>, test: (id: string) => boolean) => Object.fromEntries(Object.entries(record).filter(([id]) => test(id)))
  const quests = tidyQuests(village, save)
  const toCome = partsToCome(village, quests)
  const isJob = (id: string) => isPart(id) && !toCome.includes(id)
  return {
    ...save,
    asked: save.asked.filter(isJob),
    measured: save.measured.filter(isJob),
    found: save.found.filter(isPart),
    fitted: keep(save.fitted, isJob),
    cracks: save.cracks.filter(({ part }) => isJob(part)),
    printers: save.printers.map(printer => printer.job && !isKnown(printer.job) ? { ...printer, job: null } : printer),
    spools: { ...NO_PLASTIC, ...save.spools },
    shelf: save.shelf.filter(isKnown),
    carrying: save.carrying.filter(isKnown),
    orders: save.orders.filter(({ item }) => isItem(item)),
    stock: keep(save.stock, isCopy),
    friends: save.friends.filter(isItem),
    settled: keep(save.settled, isPart),
    quests,
    finishes: { ...NO_FINISH, ...save.finishes },
    cards: save.cards.filter(({ item }) => isItem(item)),
    bigDays: tidyBigDays(save),
  }
}

/** Only the big days there are, and nothing printed for one that nobody could carry to it. */
function tidyBigDays(save: Save): Save['bigDays'] {
  const known = Object.entries(save.bigDays).filter(([day]) => bigDays.some(({ id }) => id === day))
  return Object.fromEntries(known.map(([id, { made, ...soFar }]) => [id, made && madeForADay(made.item)?.day === id ? { ...soFar, made } : soFar]))
}
