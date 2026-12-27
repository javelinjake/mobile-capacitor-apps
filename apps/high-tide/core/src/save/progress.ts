import type { BeachGroup } from '../beaches'
import type { Ending } from '../play/ending'
import type { Beach, Scoop } from '../tide/types'
import type { BeachRecord, Save, Score } from './save'
import { BEACHES, groupOf, GROUPS, numberOf } from '../beaches'
import { starsFor } from '../play/castle'
import { readScoops, writeScoops } from '../play/scoop-code'

const UNTOUCHED: BeachRecord = { tides: 0, losses: 0, stars: 0 }

/** Losses in a row before a beach can be skipped for nothing. */
export const SKIP_AFTER = 5
/** One short advert after this many beaches, and none in the first ten. */
export const AD_EVERY = 4
export const NO_ADS_BEFORE = 11

export const recordOf = (save: Save, beachId: string): BeachRecord => save.beaches[beachId] ?? UNTOUCHED

function changeRecord(save: Save, beachId: string, change: Partial<BeachRecord>): Save {
  return { ...save, beaches: { ...save.beaches, [beachId]: { ...recordOf(save, beachId), ...change } } }
}

export const starsIn = (save: Save, beaches: readonly Beach[]) => beaches.reduce((sum, { id }) => sum + recordOf(save, id).stars, 0)
/** Stars from everywhere, which is what opens a group. */
export const allStars = (save: Save) => starsIn(save, BEACHES)

export function isGroupOpen(save: Save, { opensAt }: BeachGroup): boolean {
  return opensAt === 'bought' ? save.unlocked : allStars(save) >= opensAt
}

const isDone = (save: Save, beach: Beach) => recordOf(save, beach.id).stars > 0 || recordOf(save, beach.id).wasSkipped === true

/** In an open group, the first beach is open, and each one after it once the one before is beaten or skipped. */
export function isBeachOpen(save: Save, beach: Beach): boolean {
  const group = groupOf(beach)
  if (!group)
    return false
  if (recordOf(save, beach.id).stars > 0)
    return group.opensAt !== 'bought' || save.unlocked
  if (!isGroupOpen(save, group))
    return false
  const place = group.beaches.findIndex(({ id }) => id === beach.id)
  return place === 0 || isDone(save, group.beaches[place - 1]!)
}

/** The one to play now: the first open one not beaten, then any that was skipped, then the last that is open. */
export function currentBeach(save: Save): Beach {
  const open = BEACHES.filter(beach => isBeachOpen(save, beach))
  return open.find(beach => !isDone(save, beach)) ?? open.find(({ id }) => recordOf(save, id).stars === 0) ?? open.at(-1) ?? BEACHES[0]!
}

/** The beach after this one, when it is open. */
export function beachAfter(save: Save, beach: Beach): Beach | undefined {
  const next = BEACHES[numberOf(beach)]
  return next && isBeachOpen(save, next) ? next : undefined
}

/** The next group to open with stars, and how many are still wanted. */
export function nextGroup(save: Save): { group: BeachGroup, wants: number } | undefined {
  const stars = allStars(save)
  const group = GROUPS.find(({ opensAt }) => opensAt !== 'bought' && opensAt > stars)
  return group && { group, wants: (group.opensAt as number) - stars }
}

/** Fewer scoops, then a drier castle. */
export function isBetterScore(score: Score, than: Score | undefined): boolean {
  if (!than)
    return true
  return score.scoops === than.scoops ? score.left > than.left : score.scoops < than.scoops
}

/** Remembers a tide on a beach, and leaves its sand clean for the next go. Stars only ever go up. */
export function tideFinished(save: Save, beach: Beach, scoops: readonly Scoop[], ending: Ending): Save {
  const record = recordOf(save, beach.id)
  const stars = starsFor(beach, ending.left, ending.scoops)
  const sand = { digging: '', lastDigging: writeScoops(scoops) }
  if (stars === 0)
    return changeRecord(save, beach.id, { ...sand, tides: record.tides + 1, losses: record.losses + 1 })
  const score = { scoops: ending.scoops, left: ending.left }
  // A go worth more stars is the better one, even with more scoops: one scoop and a third of a castle is not a record.
  const isBest = stars > record.stars || (stars === record.stars && isBetterScore(score, record.best))
  const isFirst = record.stars === 0
  const next = changeRecord(save, beach.id, { ...sand, tides: record.tides + 1, losses: 0, stars: Math.max(stars, record.stars), ...(isBest ? { best: score } : {}) })
  return isFirst && numberOf(beach) >= NO_ADS_BEFORE ? { ...next, beatenSinceAd: next.beatenSinceAd + 1 } : next
}

export function canSkip(save: Save, beach: Beach): boolean {
  const { losses, stars, wasSkipped } = recordOf(save, beach.id)
  return stars === 0 && !wasSkipped && losses >= SKIP_AFTER
}

export const skipBeach = (save: Save, beach: Beach): Save => changeRecord(save, beach.id, { wasSkipped: true })

/** After every fourth beach beaten, from the eleventh on, unless they have paid. */
export const isAdDue = (save: Save) => !save.unlocked && save.beatenSinceAd >= AD_EVERY
export const adShown = (save: Save): Save => ({ ...save, beatenSinceAd: 0 })

export function keepDigging(save: Save, beachId: string, scoops: readonly Scoop[]): Save {
  const digging = writeScoops(scoops)
  return (recordOf(save, beachId).digging ?? '') === digging ? save : changeRecord(save, beachId, { digging })
}

export const diggingOn = (save: Save, beachId: string): Scoop[] => readScoops(recordOf(save, beachId).digging ?? '') ?? []

/** What the last tide came in on. */
export const lastDiggingOn = (save: Save, beachId: string): Scoop[] => readScoops(recordOf(save, beachId).lastDigging ?? '') ?? []

/** For the playtest tools: everything open, as if the first forty had two stars each and the forty more had been skipped. */
export function openEverything(save: Save): Save {
  const opened = GROUPS.flatMap(({ opensAt, beaches }) => beaches.map(({ id }) => {
    const record = recordOf(save, id)
    return [id, opensAt === 'bought' ? { ...record, wasSkipped: true } : { ...record, stars: Math.max(2, record.stars) }]
  }))
  return { ...save, unlocked: true, beaches: { ...save.beaches, ...Object.fromEntries(opened) } }
}
