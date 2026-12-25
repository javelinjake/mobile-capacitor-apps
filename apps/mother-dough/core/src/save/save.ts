import type { BakeCounts, BakeId } from '../bakes/bakes'
import type { FounderId } from '../family/founders'
import type { LookId } from '../jars/jars'
import type { KeptStarter } from '../server/messages'
import type { Feed, Jar, Starter } from '../starter/types'
import type { JarRecord } from './record'
import { canBake, NO_BAKES } from '../bakes/bakes'
import { FIRST_LOOK, looksOwned } from '../jars/jars'
import { feed, putInFridge, setSlow, takeHalf, takeOutOfFridge } from '../starter/changes'

/** The newest save format this build writes. A save with a higher number came from a newer build. */
export const SAVE_VERSION = 1 as const

export interface Settings {
  /** `ask` until he has been fed once and the question has been put. */
  reminders: 'ask' | 'on' | 'off'
  sound: boolean
  lessMovement: boolean
  /** Anonymous counts, off until allowed. */
  shareCounts: boolean
}

export const FIRST_SETTINGS: Settings = { reminders: 'ask', sound: true, lessMovement: false, shareCounts: false }

/** Where he came from, for the line under his name. */
export interface Roots { founder: FounderId, generation: number }

/** Everything the phone remembers. The jar works from this alone, with no signal and no server. */
export interface Save {
  version: typeof SAVE_VERSION
  starter: Starter | null
  roots: Roots | null
  look: LookId
  bakes: BakeCounts
  feeds: number
  lastFedAt: number
  /** The one purchase. */
  ownsJars: boolean
  /** Jars this player has reported, whose names they aren't shown again. */
  reported: string[]
  settings: Settings
}

export function newSave(): Save {
  return {
    version: SAVE_VERSION,
    starter: null,
    roots: null,
    look: FIRST_LOOK,
    bakes: NO_BAKES,
    feeds: 0,
    lastFedAt: 0,
    ownsJars: false,
    reported: [],
    settings: FIRST_SETTINGS,
  }
}

/** Changes how he is, if there is one. The same save comes back when nothing changed, so nothing is written or sent. */
function changeStarter(save: Save, change: (starter: Starter) => Starter, more: (save: Save) => Partial<Save> = () => ({})): Save {
  if (!save.starter)
    return save
  const starter = change(save.starter)
  return starter === save.starter ? save : { ...save, starter, ...more(save) }
}

export function feedHim(save: Save, amounts: Feed, now: number, day: string) {
  return changeStarter(save, starter => feed(starter, amounts, now, day), ({ feeds }) => ({ feeds: feeds + 1, lastFedAt: now }))
}

export function bakeWithHim(save: Save, id: BakeId, now: number): Save {
  return changeStarter(
    save,
    starter => canBake(id, starter, now) ? takeHalf(starter, now) : starter,
    ({ bakes }) => ({ bakes: { ...bakes, [id]: bakes[id] + 1 } }),
  )
}

/** Half of him has gone. The server has said yes by the time this is called, so it is taken even if he has since sunk. */
export const giveHalfAway = (save: Save) => changeStarter(save, starter => ({ ...starter, halfTaken: true }))

export function setFridge(save: Save, isIn: boolean, now: number) {
  return changeStarter(save, starter => isIn ? putInFridge(starter, now) : takeOutOfFridge(starter, now))
}

export const slowHim = (save: Save, slow: boolean, now: number) => changeStarter(save, starter => setSlow(starter, slow, now))

export const nameHim = (save: Save, name: string) => changeStarter(save, starter => starter.name === name ? starter : { ...starter, name })

export function moveHim(save: Save, town: string | null): Save {
  return changeStarter(save, ({ town: _, ...starter }) => town ? { ...starter, town } : starter)
}

/** Dresses the jar, in one of the free ones or one that has been paid for. */
export function dressHim(save: Save, look: LookId): Save {
  return look !== save.look && looksOwned(save.ownsJars).some(({ id }) => id === look) ? { ...save, look } : save
}

export const buyJars = (save: Save): Save => save.ownsJars ? save : { ...save, ownsJars: true }

export const hideName = (save: Save, id: string): Save => save.reported.includes(id) ? save : { ...save, reported: [...save.reported, id] }

/** What the server is sent, or null with nobody in the jar. */
export function recordOf({ starter, look, bakes, feeds, lastFedAt }: Save): JarRecord | null {
  if (!starter)
    return null
  const { flour, water, fedAt, fedOn, fridgeSince, slow, feedsOwed, halfTaken, wetDays, town } = starter
  const jar: Jar = { flour, water, fedAt, fedOn, slow, feedsOwed, halfTaken, wetDays, ...fridgeSince === undefined ? {} : { fridgeSince } }
  return { jar, lastFedAt, feeds, bakes, look, town: town ?? null }
}

/** Puts a starter from the server in the jar: a new piece that has just been named, or the one this player had before. */
export function bringHome(save: Save, { id, name, parent, born, founder, generation, record }: KeptStarter): Save {
  const { jar, town, ...rest } = record
  return { ...save, ...rest, starter: { ...jar, id, name, parent, born, ...town ? { town } : {} }, roots: { founder, generation } }
}

/** Forgets him, and keeps what has been paid for and the settings. */
export const emptyJar = (save: Save): Save => ({ ...newSave(), ownsJars: save.ownsJars, settings: save.settings })
