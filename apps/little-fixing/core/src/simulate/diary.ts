import type { Save, SkillId, Village } from '../rules/types'
import { bigDayFor } from '../rules/big-day-prints'
import { everyPart, find, isDone } from '../rules/items'
import { asksToday, canFind } from '../rules/jobs'
import { inTheSkip, onTheKerb } from '../rules/kerb'
import { unread } from '../rules/letters'
import { messageWaiting } from '../rules/other-light'
import { questsOffered, stepOf, underWay } from '../rules/quests'
import { smallThingToday } from '../rules/small-things'
import { pitchToday } from '../rules/stall'
import { watched } from './quests'

/**
 * What the village had to offer on each day of a game, whoever was playing it: what was new, how many jobs were open at
 * once, and whether there was ever nothing but more of the same. It is about the village and not the player, so somebody who
 * walks past every side quest still has them counted.
 */

export interface DayInTheVillage {
  /** Things to do that were not there on any day before. Boxes and cards on the board come every day, so they are not counted. */
  fresh: number
  /** The most jobs open at once: repairs, the house, side quests and the villages. */
  open: number
}

/** One job, and what it asks for at the bench. A side quest is one job, from the first word to the last. */
interface OpenJob { id: string, skills: readonly SkillId[] }

export interface Diary {
  days: Record<number, DayInTheVillage>
  /** The days there was an order in the book: a new one, or one that nobody had seen to. Not something new, but something to do. */
  ordered: Set<number>
  /** Times that two jobs running wanted the same skill, and so did everything else there was to do. */
  moreOfTheSame: number
}

function makesOf(village: Village, save: Save, quest: ReturnType<typeof underWay>[number]): readonly SkillId[] {
  const step = stepOf(save, quest)
  const part = step?.kind === 'make' ? step.part : quest.steps.flatMap(each => each.kind === 'make' ? [each.part] : [])[0]
  return part ? find(village, part).skills ?? [] : []
}

/** Everything anybody would like mended or made today, that you could get to. */
export function openJobs(village: Village, save: Save): OpenJob[] {
  const repair = (id: string): OpenJob => ({ id, skills: find(village, id).skills ?? [] })
  const quests = [...underWay(village, save), ...questsOffered(village, watched(village, save))]
  const repairs = new Set([
    // A second go at something is not another job.
    ...save.asked.filter(id => !find(village, id).comesFrom && !isDone(village, save, id)),
    ...asksToday(village, save).map(({ id }) => id),
    ...everyPart(village).filter(({ id }) => canFind(village, save, id)).map(({ id }) => id),
  ])
  return [...[...repairs].map(repair), ...quests.map(quest => ({ id: quest.id, skills: makesOf(village, save, quest) }))]
}

/** What is there for good once it has come: the notice board, and a table to sell from. Only the first day of each is news. */
function firsts(save: Save): string[] {
  return [
    ...save.cards.length > 0 ? ['the-board'] : [],
    ...pitchToday(save) ? [`a-stall-${pitchToday(save)!.area}`] : [],
  ]
}

/** Something on today that is nobody's job, and is not there every day. */
function alsoOn(save: Save): string[] {
  const big = bigDayFor(save, save.day)?.big.id
  const [kerb, skip] = [onTheKerb(save), inTheSkip(save)]
  const message = messageWaiting(save)
  const small = smallThingToday(save)
  return [
    ...firsts(save),
    ...big ? [`big-${big}`] : [],
    ...kerb ? [`kerb-${save.day}`] : [],
    ...skip ? [`skip-${save.day}`] : [],
    ...unread(save).map(({ id }) => `letter-${id}`),
    ...message ? [`message-${message.id}`] : [],
    ...small ? [`small-${small.id}-${save.day}`] : [],
  ]
}

/** Keeps the diary of one game. `look` is for whenever anything may have changed, and `finished` for when a job is done. */
export function keepDiary(village: Village) {
  // Pat tells you about the van that morning, and this player knew already and may have slept in.
  const diary: Diary = { days: { [village.rules.deliveries.fromDay]: { fresh: 1, open: 0 } }, ordered: new Set(), moreOfTheSame: 0 }
  const known = new Set<string>()
  const done: (readonly SkillId[])[] = []

  function look(save: Save) {
    const jobs = openJobs(village, save)
    const today = diary.days[save.day] ??= { fresh: 0, open: 0 }
    for (const id of [...jobs.map(job => job.id), ...alsoOn(save)].filter(one => !known.has(one))) {
      known.add(id)
      today.fresh++
    }
    today.open = Math.max(today.open, jobs.length)
    // One that came while they were asleep has been there since then.
    for (const { day } of save.boxes) {
      for (let since = day; since <= save.day; since++)
        diary.ordered.add(since)
    }
    return jobs
  }

  return {
    diary,
    look: (save: Save): void => void look(save),
    finished(save: Save, partId: string) {
      done.push(find(village, partId).skills ?? [])
      const jobs = look(save)
      const [last = [], before = []] = done.slice(-2).toReversed()
      const running = last.filter(skill => before.includes(skill))
      if (jobs.length > 1 && running.some(skill => jobs.every(({ skills }) => skills.includes(skill))))
        diary.moreOfTheSame++
    },
  }
}

/** The days from the first to this one. One that was slept through had nothing in it. */
const until = ({ days }: Diary, last: number): DayInTheVillage[] => Array.from({ length: last }, (_, index) => days[index + 1] ?? { fresh: 0, open: 0 })

const share = <Thing>(all: readonly Thing[], isOne: (thing: Thing) => boolean) => all.filter(isOne).length / all.length

/** Days with a job open, something new, or at least an order in the book. */
export function daysWithSomethingToDo(diary: Diary, last: number): number {
  return until(diary, last).filter(({ fresh, open }, index) => fresh > 0 || open > 0 || diary.ordered.has(index + 1)).length
}

export const daysWithSomethingNew = (diary: Diary, last: number): number => share(until(diary, last), ({ fresh }) => fresh > 0)

/** The most days running with nothing new on them. */
export function stalest(diary: Diary, last: number): number {
  let [most, running] = [0, 0]
  for (const { fresh } of until(diary, last)) {
    running = fresh > 0 ? 0 : running + 1
    most = Math.max(most, running)
  }
  return most
}

export const daysWithEnoughOpen = (diary: Diary, last: number, [fewest, most]: readonly [number, number]): number => share(until(diary, last), ({ open }) => open >= fewest && open <= most)
