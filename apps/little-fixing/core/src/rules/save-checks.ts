import type { Print, Save, Village } from './types'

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
const maybe = (check: Check): Check => value => value === undefined || check(value)
const shapeOf = (checks: Record<string, Check>): Check => value => isObject(value) && Object.entries(checks).every(([field, check]) => check(value[field]))

const BENCHES = ['harbour', 'allotments', 'station', 'observatory']
const NO_PLASTIC: Save['spools'] = { PLA: 0, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 }

export function checksFor(village: Village): Record<keyof Save, Check> {
  const isPlastic = oneOf(village.plastics.map(({ id }) => id))
  const isArea = oneOf(village.areas.map(({ id }) => id))
  const print = { part: isText, plastic: isPlastic, for: maybe(isText), bench: maybe(oneOf(BENCHES)), printer: maybe(isText) }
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
    fitted: recordOf(shapeOf({ day: isCount, plastic: isPlastic, pieces: isCount })),
    lastFitted: recordOf(isCount),
    cracks: listOf(shapeOf({ part: isText, day: isCount })),
    printers: listOf(shapeOf({ id: isText, kind: oneOf(['small', 'large', 'travelling']), job: value => value === null || isJob(value) })),
    spools: value => recordOf(isCount)(value) && Object.keys(value as object).every(isPlastic),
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
  }
}

/** Lets go of anything about a part this version of the game does not have, and counts a plastic it was not told of as none. */
export function tidy(village: Village, save: Save): Save {
  const isPart = (id: string) => village.parts.some(part => part.id === id)
  const isItem = (id: string) => isPart(id) || village.everyday.some(item => item.id === id)
  const isKnown = ({ part }: Print) => isItem(part)
  const keep = <T>(record: Record<string, T>, test: (id: string) => boolean) => Object.fromEntries(Object.entries(record).filter(([id]) => test(id)))
  return {
    ...save,
    asked: save.asked.filter(isPart),
    measured: save.measured.filter(isPart),
    found: save.found.filter(isPart),
    fitted: keep(save.fitted, isPart),
    cracks: save.cracks.filter(({ part }) => isPart(part)),
    printers: save.printers.map(printer => printer.job && !isKnown(printer.job) ? { ...printer, job: null } : printer),
    spools: { ...NO_PLASTIC, ...save.spools },
    shelf: save.shelf.filter(isKnown),
    carrying: save.carrying.filter(isKnown),
    orders: save.orders.filter(({ item }) => isItem(item)),
    stock: keep(save.stock, isItem),
    friends: save.friends.filter(isItem),
  }
}
