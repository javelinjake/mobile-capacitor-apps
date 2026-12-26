import type { AreaId, Save, Village } from './types'
import { DAY_STARTS } from './calendar'
import { everyPart } from './items'
import { checksFor, tidy } from './save-checks'
import { rules } from './village'

/** A new game, and reading one back that was stored by this version of the game or an older one. */

export const SAVE_VERSION = 1

/** The first morning: a little money, one small printer, and a little of every plastic but Nylon. */
export function newSave(seed: number): Save {
  const { cash, canCarry, spools } = rules.start
  return {
    version: SAVE_VERSION,
    seed,
    day: 1,
    minute: DAY_STARTS,
    cash,
    open: ['home'],
    hasTicket: false,
    place: 'box-room',
    asked: [],
    measured: [],
    found: [],
    fitted: {},
    lastFitted: {},
    cracks: [],
    printers: [{ id: 'printer-1', kind: 'small', job: null }],
    spools: { ...spools },
    shelf: [],
    carrying: [],
    canCarry,
    gear: [],
    orders: [],
    nextOrder: 1,
    stock: {},
    friends: [],
    lastStall: 0,
    today: [],
    seen: [],
    skills: {},
    settled: {},
    deliveries: [],
    finishes: { silk: 0, wood: 0, glow: 0, beach: 0 },
    stamps: 0,
    quests: {},
    presents: {},
    rewards: [],
    designs: [],
    finds: {},
    beach: { day: 0, taken: [], bits: 0 },
    apart: { taken: [], underArm: [], off: [], done: [], kerbDay: 0, skipDay: 0, jar: 0 },
    homeShelf: [],
    cards: [],
    bigDays: {},
    lantern: '',
    plans: {},
    letters: [],
    daily: { date: '', count: 0 },
  }
}

type Stored = Record<string, unknown>
/** Turns a save of one version into the next. The new number is written for it. */
export type Upgrade = (old: Stored) => Stored

/**
 * One for every time the shape has changed, by the version it starts from. When it changes: raise `SAVE_VERSION`, write
 * the step from the old number here, and keep every older step for good. Somebody's village depends on it.
 */
export const UPGRADES: Readonly<Record<number, Upgrade>> = {}

/** The same shape `@ld/offline` reads its snapshots with. */
export type SaveRead = { ok: true, value: Save } | { ok: false, reason: 'future' | 'invalid', detail: string }

const invalid = (detail: string): SaveRead => ({ ok: false, reason: 'invalid', detail })
const isStored = (raw: unknown): raw is Stored => typeof raw === 'object' && raw !== null && !Array.isArray(raw)

/**
 * Reads a stored save, as text or already parsed. One from a newer version of the game is left well alone. A field that
 * is not there is filled in from the rest of the village, a part the game no longer has is let go, and a field with the
 * wrong sort of thing in it makes the whole save invalid.
 */
export function decodeSave(village: Village, raw: unknown, upgrades: Readonly<Record<number, Upgrade>> = UPGRADES): SaveRead {
  try {
    const stored: unknown = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (!isStored(stored) || !Number.isInteger(stored.version))
      return invalid('not a save')
    const version = stored.version as number
    if (version > SAVE_VERSION)
      return { ok: false, reason: 'future', detail: `version ${version}` }
    return check(village, upgraded(stored, version, upgrades))
  }
  catch (error) {
    return invalid(String(error))
  }
}

function upgraded(stored: Stored, from: number, upgrades: Readonly<Record<number, Upgrade>>): Stored {
  let save = stored
  for (let version = from; version < SAVE_VERSION; version++) {
    const upgrade = upgrades[version]
    if (!upgrade)
      throw new Error(`No way on from version ${version}`)
    save = { ...upgrade(save), version: version + 1 }
  }
  return save
}

function check(village: Village, stored: Stored): SaveRead {
  const checks = checksFor(village)
  const fields = Object.keys(checks) as (keyof Save)[]
  const wrong = fields.filter(field => stored[field] !== undefined && !checks[field](stored[field]))
  if (wrong.length > 0)
    return invalid(`wrong: ${wrong.join(', ')}`)
  const known = Object.fromEntries(fields.filter(field => stored[field] !== undefined).map(field => [field, stored[field]])) as Partial<Save>
  return { ok: true, value: tidy(village, { ...guess(village, known), ...known }) }
}

/** What the missing fields must have been, going by the ones that are there. */
function guess(village: Village, known: Partial<Save>): Save {
  const { fitted = {}, gear = [], orders = [], asked = [], seed = 0 } = known
  const opened = everyPart(village).flatMap(({ id, opens }): AreaId[] => fitted[id] && opens ? [opens] : [])
  const first = newSave(seed)
  return {
    ...first,
    open: ['home', ...opened],
    measured: [...Object.keys(fitted), ...asked],
    canCarry: Math.max(first.canCarry, ...gear.map(id => village.rules.carrying[id] ?? 0)),
    nextOrder: Math.max(0, ...orders.map(({ id }) => Number(id.replace('order-', '')) || 0)) + 1,
  }
}
