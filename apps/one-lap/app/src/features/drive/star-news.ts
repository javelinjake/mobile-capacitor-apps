import type { Level, StarsOn, StarTimes, TrackId } from '@ld/one-lap-core'
import { CUPS, gapWords, isLevelOpen, levelAfter, levelsOf, MOST_STARS, nextStar, STARS_FOR_NEXT_CUP, starsFor, starsInCup } from '@ld/one-lap-core'
import { starsWords } from '@/lib/words'

export interface StarNews {
  /** Stars held on this track at this pace, this lap included. */
  held: number
  /** How many of them this lap won. */
  fresh: number
  words: string
}

const NTH = ['first', 'second', 'third']

/** What a lap did for your stars, and how far off the next one it was. */
export function starNews(steps: number, before: number | null, times: StarTimes): StarNews {
  const had = before === null ? 0 : starsFor(before, times)
  const held = Math.max(had, starsFor(steps, times))
  const next = nextStar(Math.min(steps, before ?? steps), times)
  const off = next && `${gapWords(steps - next.steps)} off`
  if (held === had)
    return { held, fresh: 0, words: next ? `${off} your ${NTH[held]} star.` : '' }
  return { held, fresh: held - had, words: next ? `That’s ${starsWords(held)}. ${off} the ${NTH[held]}.` : 'That’s all three stars.' }
}

export interface LevelNews {
  /** The next level, once it is open. */
  next: Level | null
  /** Time to go on to it: this lap opened it, or won the last star there was here. */
  isTime: boolean
  /** What has just opened, or what it would take. */
  note: string | null
}

/** What a lap of a level opened. `starsOn` is what was held before it, and `stars` what the lap itself was worth. */
export function levelNews(level: Level, starsOn: StarsOn, stars: number, nameOf: (id: TrackId) => string | undefined): LevelNews {
  const now: StarsOn = id => (id === level.id ? Math.max(stars, starsOn(id) ?? 0) : starsOn(id))
  const next = levelAfter(level)
  const isOpen = next !== null && isLevelOpen(next, now)
  const wonLast = stars === MOST_STARS && (starsOn(level.id) ?? 0) < MOST_STARS
  const news = { next: isOpen ? next : null, isTime: isOpen && (wonLast || !isLevelOpen(next, starsOn)) }

  const cup = CUPS[CUPS.findIndex(one => one.id === level.cup.id) + 1]
  const first = cup && levelsOf(cup)[0]!
  if (first && isLevelOpen(first, now) && !isLevelOpen(first, starsOn))
    return { ...news, note: `The ${cup.name} is open.` }
  if (!next || isOpen)
    return { ...news, note: null }
  return {
    ...news,
    note: next.cup.id === level.cup.id
      ? `One star here opens ${nameOf(next.id) ?? 'the next track'}.`
      : `${STARS_FOR_NEXT_CUP} stars open the ${next.cup.name}. You have ${starsInCup(level.cup, now)}.`,
  }
}
