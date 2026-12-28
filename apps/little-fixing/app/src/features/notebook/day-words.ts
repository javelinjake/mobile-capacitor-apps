import type { MonthSoFar, OnADay, Pitch, Regular, RoomId, Save } from '@ld/little-fixing-core'
import { areaName, bigDayInShort, bigDaysSoon, broughtTo, capital, clockWords, DAY_STARTS, dayName, find, forADay, inASentence, MARKET_OPENS, monthOf, nextWithSomethingOn, questWords, rooms, smallWords, told, toMakeForADay, village, whatsOn, whichMorning, whoIsAt } from '@ld/little-fixing-core'
import { afterAWord } from './job-words'
import { lowerFirst } from './places'

/** What the calendar says about a day. */

const count = (number: number, one: string, many: string) => `${number} ${number === 1 ? one : many}`
/** "the gate handle". The missing F brings a "the" of its own, and keeps its capital. */
function theThing(part: string): string {
  const { name } = find(village, part)
  return name.startsWith('The ') ? inASentence(name) : `the ${lowerFirst(name)}`
}
const NO_WAY = { broken: ' There’s no way there yet.', ticket: ' It’s past the tram, so it needs the ticket.' } as const

/** More than this many and the rest are only counted. */
const MOST_NAMED = 3

function mendedList(parts: string[]): string {
  const named = parts.length > MOST_NAMED ? parts.slice(0, MOST_NAMED - 1) : parts
  const all = [...named.map(theThing), ...(named.length < parts.length ? [`${parts.length - named.length} more`] : [])]
  return all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : all[0]!
}

/** Somebody who leaves something on your step on the same day every week. */
const REGULARS: Partial<Record<Regular['reward'], { words: string, inShort: string }>> = {
  'maize': { words: 'Fitz leaves you a spool of PLA, made out of his maize.', inShort: 'Fitz’s spool' },
  'night-boats': { words: 'A night boat puts in, and leaves you a spool in a finish. Nobody ever knows which.', inShort: 'the night boat' },
}

/** There is one on the pier, or on Pat’s step until then, and one in a village that has taken to you. */
function yourStall(area: Pitch['area']): string {
  if (area === 'street')
    return 'your table on Pat’s step'
  return area === 'pier' ? 'your stall on the pier' : `your table at ${areaName(village, area)}`
}

/** "You went. The gravy got all the way." */
const wentWords = (save: Save, id: string) => ['You went.', bigDayInShort(save, id) ?? []].flat().join(' ')

/** What there is to print for a big day that is nearly here, or that you have. */
function toMakeWords(save: Save, id: string): string {
  if (!bigDaysSoon(save).some(({ big }) => big.id === id))
    return ''
  const first = toMakeForADay(save).find(({ id: item }) => forADay(item)!.day === id)
  const made = broughtTo(save, id)
  if (made)
    return ` You’ve printed ${forADay(made)!.carry} for it.`
  return first ? ` You could print ${forADay(first.id)!.carry} for it.` : ''
}

/** One thing on a day, in a line or two. */
function lineFor(thing: OnADay, save: Save, day: number): string {
  switch (thing.kind) {
    case 'big-day': {
      const { big, isOver, youWent, noWay } = thing
      if (isOver)
        return `${big.name}. ${youWent ? wentWords(save, big.id) : `It’s been and gone, and it’ll be round again next ${big.month}.`}`
      if (youWent)
        return `${big.name}. ${wentWords(save, big.id)}`
      return `${big.name}. ${capital(inASentence(rooms[big.room].name))}, ${clockWords(big.opens)} to ${clockWords(big.closes)}.${noWay ? NO_WAY[noWay] : toMakeWords(save, big.id)}`
    }
    case 'place':
      return `The first day ${inASentence(areaName(village, thing.area))} can open. ${thing.needs ? `It needs ${theThing(thing.needs)}.` : `See ${thing.who} about it.`}${thing.needsTicket ? ' It’s past the tram, so it needs the ticket as well.' : ''}`
    case 'parcel':
      return `${thing.count === 1 ? 'A parcel' : `${thing.count} parcels`} of filament, ${thing.isHere ? 'on your step' : thing.minute === DAY_STARTS ? 'first thing' : `at ${clockWords(thing.minute)}`}.`
    case 'regular':
      return REGULARS[thing.regular.reward]!.words
    case 'party':
      return `Everybody’s coming round to yours, from ${clockWords(thing.minute)}.`
    case 'market':
      return `The market’s on the quay from ${clockWords(MARKET_OPENS)}, so there’ll be another box.`
    case 'stall': {
      const { area, opens, closes } = thing.pitch
      if (thing.isOver)
        return day < save.day ? `You and ${whoIsAt(area)} did ${yourStall(area).replace('your', 'the')}.` : `${area === 'pier' ? 'The stall' : 'The table'}’s done for this week.`
      return `${capital(yourStall(area))}, ${clockWords(opens)} to ${clockWords(closes)}. ${thing.inTheBox === 0 ? 'There’s nothing in the box for it yet.' : `${count(thing.inTheBox, 'thing', 'things')} in the box for it.`}`
    }
    case 'letters':
      return thing.count === 1 ? 'There’s a letter on the mat.' : `There are ${thing.count} letters on the mat.`
    case 'light':
      return 'The light across the water’s saying something new.'
    case 'boat':
      return thing.isFirst ? 'There’s a boat coming, from across the water.' : 'Merrin’s over from the Skerry, down at the harbour.'
    case 'to-mend':
      return `${count(thing.count, 'thing', 'things')} to mend.`
    case 'quests':
      return `${count(thing.going.length, 'side quest', 'side quests')} going on: ${thing.going.map(id => questWords[id]!.name).join(', ')}.`
    case 'after-a-word':
      return afterAWord(thing.who)
    case 'quiet':
      return `${told.nothingUntil(save.day, thing.until, thing.keeps ?? false)}${thing.isKerbDay ? ', and that’s only kerb day' : ''}. You could sleep in.`
    case 'kerb':
      return thing.youTookIt ? 'Kerb day. You brought something home.' : 'Kerb day. People leave what’s broken outside, for anybody who wants it.'
    case 'small':
      return thing.isDone ? smallWords.didWords(thing.id) : `${smallWords.hintFor(thing.id)}.`
    case 'mended':
      return `You mended ${mendedList(thing.parts)}.`
    case 'made':
      return `${questWords[thing.quest]!.name}: you made ${theThing(thing.part)}.`
  }
}

/** What it is called when it is only the next thing coming up. */
function inShort(thing: OnADay): string {
  switch (thing.kind) {
    case 'big-day': return thing.big.name
    case 'place': return `the first day ${inASentence(areaName(village, thing.area))} can open`
    case 'parcel': return thing.count === 1 ? 'a parcel' : `${thing.count} parcels`
    case 'regular': return REGULARS[thing.regular.reward]!.inShort
    case 'party': return 'everybody coming round'
    case 'market': return 'the market'
    case 'kerb': return 'kerb day'
    case 'boat': return thing.isFirst ? 'the boat' : 'Merrin coming over'
    case 'stall': return thing.pitch.area === 'pier' ? 'the stall' : yourStall(thing.pitch.area)
    default: return 'nothing much'
  }
}

/** "tomorrow", "on Saturday", or "on Saturday in June" once it is another month. */
function whenWords(save: Save, day: number): string {
  const isAnotherMonth = day > save.day + 1 && monthOf(day) !== monthOf(save.day)
  return `${whichMorning(save.day, day)}${isAnotherMonth ? ` in ${monthOf(day)}` : ''}`
}

/** What is next, for today and for a day to come with nothing on it. */
function nextWords(save: Save, day: number): string[] {
  const next = nextWithSomethingOn(village, save, day)
  return next ? [`Next is ${inShort(next.first)}, ${whenWords(save, next.day)}.`] : []
}

/** For a day to come with nothing on it. They take it in turns, so that no two empty days together say the same. */
const NOTHING_YET = [
  'Nothing down for it yet.',
  'A clean page. Nobody has asked for it.',
  'Nothing on. That’s never stopped anybody.',
  'An empty square, with room for something in it.',
  'Nothing yet. Something will come loose.',
]
/** And for one that is over. */
const NOTHING_DONE = [
  'Nothing written down. It was a good day for it.',
  'Not a word. You must have been busy.',
  'Nothing written down. Some days are like that.',
]
const inTurn = (lines: string[], day: number) => lines[day % lines.length]!

export interface DayWords {
  title: string
  lines: string[]
}

/** Everything there is to read about a day. There is always something. */
export function dayWords(save: Save, day: number, here: RoomId | null = null): DayWords {
  const lines = whatsOn(village, save, day, here).map(thing => lineFor(thing, save, day))
  if (day === save.day)
    return { title: `Today, ${told.dayOutside(save)}`, lines: [...(lines.length > 0 ? lines : ['Nothing written down for today.']), ...nextWords(save, day)] }
  const title = monthOf(day) === monthOf(save.day) ? dayName(day) : `${dayName(day)} in ${monthOf(day)}`
  if (lines.length > 0)
    return { title, lines }
  return { title, lines: day < save.day ? [inTurn(NOTHING_DONE, day)] : [inTurn(NOTHING_YET, day), ...nextWords(save, day)] }
}

/** The pictures on a day, the one that matters most first. Nothing for what is only about this minute. */
export function picturesOn(save: Save, day: number): string[] {
  return whatsOn(village, save, day).flatMap((thing) => {
    switch (thing.kind) {
      case 'big-day': return [thing.big.id]
      case 'place': return ['way-in']
      case 'regular': return [thing.regular.reward]
      case 'party':
      case 'letters':
      case 'light':
      case 'boat':
      case 'parcel':
      case 'market':
      case 'stall': return [thing.kind]
      case 'kerb': return ['kerb-day']
      case 'small': return ['small-thing']
      case 'mended': return thing.parts
      case 'made': return [thing.part]
      default: return []
    }
  })
}

/** For the button: "Saturday, 3 things on it". What they are is read out once it is chosen. */
export function dayLabel(save: Save, day: number): string {
  const isToday = day === save.day ? ', today' : ''
  const things = picturesOn(save, day).length
  return `${dayName(day)} in ${monthOf(day)}${isToday}${things > 0 ? `, ${count(things, 'thing', 'things')} on it` : ''}`
}

/** A month in the row of twelve, for somebody who cannot see it. */
export function monthLabel({ month, isNow, youWentTo }: MonthSoFar): string {
  return `${month}${isNow ? ', this month' : ''}${youWentTo.length > 0 ? `. You went to ${youWentTo.map(({ name }) => name).join(' and ')}` : ''}`
}
