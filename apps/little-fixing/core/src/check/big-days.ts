import type { SetUp } from '../rules/big-day-set-ups'
import type { BigDay } from '../rules/big-days'
import type { Village, Who } from '../rules/types'
import type { BigDayWords, Says } from '../story/big-days'
import { rooms } from '../places/rooms'
import { setUps } from '../rules/big-day-set-ups'
import { bigDays } from '../rules/big-days'
import { NOD_OFF } from '../rules/calendar'
import { everyPart } from '../rules/items'
import { bigDayWords } from '../story/big-days'
import { standingProblems } from './big-day-places'

/**
 * Whether every big day anybody has started on is whole: everybody who comes has somewhere to stand and something to say
 * before, during and after, every way it can go has words and something to give, and nothing put out for it is in the way.
 * The next one is a file of data, a file of words and a game, so this is what tells whoever makes it which bit is missing.
 */
export function checkBigDays(village: Village, plans: Record<string, SetUp> = setUps, words: Record<string, BigDayWords> = bigDayWords): string[] {
  const named = new Set(bigDays.map(({ id }) => id))
  return [
    ...bigDays.flatMap((big) => {
      const [plan, said] = [plans[big.id], words[big.id]]
      return problemsWith(village, big, plan, said).map(problem => `${big.name}: ${problem}`)
    }),
    ...[...new Set([...Object.keys(plans), ...Object.keys(words)])].filter(id => !named.has(id)).map(id => `“${id}” is a big day that is not in big-days.json`),
  ]
}

/** The ones nobody has made anything of yet. Until somebody does they are a name on the calendar, and nothing else is wrong with them. */
export function bigDaysToMake(plans: Record<string, SetUp> = setUps, words: Record<string, BigDayWords> = bigDayWords): string[] {
  return bigDays.filter(({ id }) => !plans[id] && !words[id]).map(({ name }) => name)
}

function problemsWith(village: Village, big: BigDay, plan: SetUp | undefined, words: BigDayWords | undefined): string[] {
  const { id } = big
  if (!plan && !words)
    return []
  if (!plan)
    return [`has words, and no set-up: that is core/src/rules/big-days/${id}.json, and a line for it in rules/big-day-set-ups.ts`]
  if (!words)
    return [`has a set-up, and no words: they go in core/src/story/big-days/${id}.ts, with a line for them in the index there`]
  return [...checkSetUp(village, big, plan), ...standingProblems(village, big, plan), ...checkWords(plan, words)]
}

function checkSetUp(village: Village, big: BigDay, { host, comes, things, prints, takes, ends, hasNoPage }: SetUp): string[] {
  const isAnArea = rooms[big.room].area === big.area
  return [
    ...isAnArea ? [] : [`is in ${big.room}, which is not in ${big.area}`],
    ...comes.some(({ who }) => who === host) ? [] : [`${host} runs it, and does not come`],
    ...hasNoPage || things.some(({ starts }) => starts) ? [] : ['has nothing to press A on to start it: one of its things needs “starts”'],
    ...prints.length > 0 ? [] : ['has nothing to print for it'],
    ...prints.flatMap(print => [
      ...village.plastics.some(({ id }) => id === print.plastic) ? [] : [`${print.id} is made of “${print.plastic}”, which nobody sells`],
      ...print.minutes > 0 ? [] : [`${print.id} takes no time to print`],
      ...everyPart(village).some(({ id }) => id === print.id) || [...village.everyday, ...village.designs].some(({ id }) => id === print.id) ? [`${print.id} is the name of something else you can print`] : [],
    ]),
    ...takes.minutes > 0 && takes.seconds > 0 ? [] : ['takes no time at all'],
    ...big.closes + takes.minutes < NOD_OFF ? [] : ['goes on until you nod off'],
    ...Object.keys(ends).length > 1 ? [] : ['can only go one way'],
    ...Object.values(ends).flat().flatMap((gift) => {
      if ('design' in gift)
        return village.designs.some(({ id }) => id === gift.design) ? [] : [`gives the drawing “${gift.design}”, which nobody has drawn`]
      if ('finish' in gift)
        return gift.finish === 'beach' ? ['gives a spool of Beach, which is only ever your own'] : []
      return 'spool' in gift && !village.plastics.some(({ id }) => id === gift.spool) ? [`gives a spool of “${gift.spool}”, which nobody sells`] : []
    }),
  ]
}

const names = (record: object) => Object.keys(record)
const has = (says: Says, who: Who) => says[who] !== undefined

/** Told by a few people, one of them somebody you can always get to. */
const ALWAYS_NEAR: Who[] = ['Bex', 'Len', 'Pat', 'Sunita', 'Marta', 'Wren', 'Dev', 'Mrs Lall']

function checkWords({ host, comes, things, prints, ends }: SetUp, words: BigDayWords): string[] {
  const guests = [...new Set(comes.map(({ who }) => who))]
  const everyEnd = Object.values(words.ends)
  const tellers = names(words.news) as Who[]
  return [
    ...tellers.length >= 3 && tellers.some(who => ALWAYS_NEAR.includes(who)) ? [] : ['needs three people to mention it beforehand, one of them on the high street'],
    ...sameNames(names(ends), names(words.ends), 'way it can go', 'ends'),
    ...sameNames(things.map(({ id }) => id), names(words.things), 'thing put out', 'things'),
    ...sameNames(prints.map(({ id }) => id), names(words.prints), 'thing to print', 'prints'),
    ...guests.filter(who => !has(words.before, who)).map(who => `${who} has nothing to say beforehand`),
    ...guests.filter(who => !has(words.during, who)).map(who => `${who} has nothing to say while it is on`),
    ...guests.filter(who => !has(words.after, who) && !everyEnd.every(end => has(end.after, who))).map(who => `${who} has nothing to say once you have done your part`),
    ...Object.entries(words.ends).flatMap(([went, end]) => [
      ...end.says.length > 0 ? [] : [`nobody says anything when it goes “${went}”`],
      ...has(end.after, host) ? [] : [`${host} says nothing about it going “${went}”`],
      ...names(end.nextDay).length > 0 ? [] : [`nobody mentions “${went}” the day after`],
      ...names(end.lastYear).length > 0 ? [] : [`nobody remembers “${went}” a year later`],
    ]),
    ...names(words.missed).length > 1 ? [] : ['needs two people with something kind to say to somebody who missed it'],
    ...words.asks.some(({ who }) => who === host) ? [] : [`${host} has to be the one to ask you`],
    ...words.lent.some(({ who }) => who !== null) ? [] : ['nobody lends you what you did not print'],
  ]
}

function sameNames(wanted: string[], written: string[], what: string, where: string): string[] {
  return [
    ...wanted.filter(id => !written.includes(id)).map(id => `the ${what} called “${id}” has no words: put them in “${where}”`),
    ...written.filter(id => !wanted.includes(id)).map(id => `has words in “${where}” for “${id}”, which is not in its set-up`),
  ]
}
