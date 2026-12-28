import type { Entry, Job, Print, RewardId, Save } from '@ld/little-fixing-core'
import { bigDayIn, capital, clockWords, DAY_STARTS, dayName, findItem, forADay, FULL_DAY, isAtHome, isFriday, isMonday, isNightOfTheLight, isPartyOn, isPartyTonight, isSaturday, isStallEarly, onTheWay, openPitch, partWords, PARTY, PARTY_OPENS, pitchToday, pounds, printsOn, regularsFor, spoolsOn, stallsDownTheLine, village, villages, windowHolds } from '@ld/little-fixing-core'

/** The end of the day in words: what came in, what is still printing, and what tomorrow is. */

const number = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`
/** What was in the ledger’s own words: "Spool of ASA", "Backpack", "The works, bay 1". */
function bought(name = 'Something', count: number) {
  // There is only the one of it, however many times you put something in.
  if (/^(?:The|Your) /.test(name))
    return name
  if (count > 1)
    return `${count} ${name.replace(/^Spool/, 'spools').replace(/^\w+ printer$/, words => `${words.toLowerCase()}s`)}`
  return `A ${name[0]!.toLowerCase()}${name.slice(1)}`
}

const LINES: Record<Entry['what'], (entry: Entry) => string> = {
  posted: ({ count }) => `${number(count, 'parcel', 'parcels')} posted`,
  mended: ({ count }) => `${number(count, 'thing', 'things')} mended`,
  stall: ({ count }) => count === 0 ? 'Nothing sold on the stall' : `${count} sold on the stall`,
  card: ({ count }) => `${number(count, 'thing', 'things')} for the notice board`,
  window: ({ count }) => `${count} sold in Pat’s window`,
  bought: ({ name, count }) => bought(name, count),
}
const FIRST: Entry['what'][] = ['posted', 'mended', 'stall', 'card', 'window', 'bought']

/** What it says in place of £0. Nobody thanked you for an evening of only looking. */
const FOR_NOTHING: Partial<Record<Entry['what'], string>> = { bought: 'free', stall: 'never mind' }

export interface TakingsLine { words: string, money: string, isOut: boolean }

/** Today’s money, a line for each kind of thing: what came in first, then what went out. */
export function takingsLines({ today }: Pick<Save, 'today'>): TakingsLine[] {
  return [...today]
    .sort((a, b) => FIRST.indexOf(a.what) - FIRST.indexOf(b.what))
    .map(entry => ({
      words: LINES[entry.what](entry),
      money: entry.money === 0 ? FOR_NOTHING[entry.what] ?? 'thanks' : `${entry.money < 0 ? '−' : '+'}${pounds(Math.abs(entry.money))}`,
      isOut: entry.money < 0,
    }))
}

const list = (names: string[]) => names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]!
/** "The lever" when somebody asked for it. A copy to sell goes by its whole name. */
const called = ({ part, for: whoFor }: Print) => whoFor ? forADay(part)?.carry ?? `the ${findItem(village, part).name.toLowerCase()}` : partWords[part]!.carry

/** What the printers will have for you at 7, and anything that will take longer. */
export function printingWords(save: Save): string {
  const jobs = save.printers.flatMap(({ job }) => job ? [job] : [])
  if (jobs.length === 0)
    return save.shelf.length > 0 ? 'Nothing’s printing. What’s done is waiting for you.' : 'Nothing’s printing. It’ll be a quiet night.'
  const untilSeven = FULL_DAY + DAY_STARTS - save.minute
  const ready = jobs.filter(({ left }) => left <= untilSeven)
  const late = jobs.filter(({ left }) => left > untilSeven)
  const says = ready.length > 0 ? [`${capital(few(ready))} will be ready when you wake.`] : []
  const last = Math.max(...late.map(({ left }) => left))
  return [...says, ...(late.length > 0 ? [`${capital(few(late))} won’t be done until ${clockWords((save.minute + last) % FULL_DAY)}.`] : [])].join(' ')
}

/** The ones people are waiting for by name, as long as there are only a few. */
function few(jobs: Job[]): string {
  const prints = jobs.flatMap(printsOn)
  const named = prints.filter(print => !print.for).map(called)
  const others = prints.length - named.length
  if (prints.length === 1)
    return called(prints[0]!)
  if (named.length === 0 || named.length > 2)
    return number(prints.length, 'print', 'prints')
  // Two of the same can only be two pieces of the one big thing.
  const once = named[0] === named[1] ? [named[0]!.replace(/piece$/, 'two pieces')] : named
  return list(others > 0 ? [...once, number(others, 'other', 'others')] : once)
}

/** What will be on the step in the morning, that you did not order. */
const COMING: Partial<Record<RewardId, string>> = {
  'maize': 'Tomorrow’s Monday, so Fitz will leave you a spool.',
  'night-boats': 'There’s a night boat due. It’ll leave you something in a finish.',
}

/** "Tomorrow’s Saturday." With the hours, when the stall is out earlier than usual. */
function saturday(save: Save, day: number): string {
  const { opens, closes } = village.rules.stall.early
  return isStallEarly({ ...save, day }) ? `Tomorrow’s Saturday. ${bigDayIn(save, day)!.name} is in the evening, so the stall’s ${clockWords(opens)} to ${clockWords(closes)}.` : 'Tomorrow’s Saturday.'
}

/** On the pier or on Pat’s step, and not packed up yet. One down the line is shut long before bed. */
function isAtHomeNow(save: Save): boolean {
  const pitch = openPitch(save)
  return pitch !== null && isAtHome(pitch)
}

/** Worth knowing before you turn the light out. Two things at most, and usually none. */
export function worthKnowing(save: Save): string[] {
  // The one night nobody wants to hear about parcels.
  if (isNightOfTheLight(save))
    return []
  const tomorrow = save.day + 1
  const inTheBox = Object.values(save.stock).reduce((sum, count) => sum + count, 0)
  const parcels = save.carrying.filter(print => print.for).length
  const comingBy = (isByCable: boolean) => onTheWay(save).filter(({ day, minute }) => day === tomorrow && (minute !== undefined) === isByCable).reduce((sum, delivery) => sum + spoolsOn(delivery), 0)
  const van = comingBy(false)
  const cable = comingBy(true)
  const away = villages.find(({ id }) => stallsDownTheLine(save).some(({ area, day }) => area === id && day === dayName(tomorrow)))
  const inWindow = save.patsWindow.slice(0, windowHolds(save)).filter(key => key !== null)
  const known: [boolean, string][] = [
    [isPartyTonight(save) && !save.seen.includes(PARTY), isPartyOn(save) ? 'They’re all downstairs. If you’d sooner sleep, they’ll come another evening.' : `Everybody’s coming round at ${clockWords(PARTY_OPENS)}. If you’d sooner sleep, they’ll come another evening.`],
    [isAtHomeNow(save) && inTheBox > 0, 'The stall’s still open, until ten. Going to bed shuts it for this week.'],
    [parcels > 0, `You’ve still got ${number(parcels, 'parcel', 'parcels')} to post. ${parcels === 1 ? 'It’ll' : 'They’ll'} keep.`],
    [van > 0, `The van’s bringing ${number(van, 'spool', 'spools')} in the morning.`],
    [cable > 0, `${number(cable, 'spool is', 'spools are')} coming over by cable car tomorrow evening.`],
    ...regularsFor(save).filter(({ day }) => day === dayName(tomorrow)).map((regular): [boolean, string] => [true, COMING[regular.reward]!]),
    [isSaturday(tomorrow) && pitchToday({ ...save, day: tomorrow }) !== null, inTheBox > 0 ? `${saturday(save, tomorrow)} ${inTheBox === 1 ? 'There’s' : 'There are'} ${number(inTheBox, 'thing', 'things')} in the box for the stall.` : `${saturday(save, tomorrow)} There’s nothing in the box for the stall yet.`],
    [away !== undefined, inTheBox > 0 ? `Tomorrow’s ${dayName(tomorrow)}. ${inTheBox === 1 ? 'There’s' : 'There are'} ${number(inTheBox, 'thing', 'things')} in the box for your table at ${away?.name}.` : `Tomorrow’s ${dayName(tomorrow)}, and there’s nothing in the box for your table at ${away?.name} yet.`],
    [isFriday(tomorrow) && save.fitted['lantern-clips'] !== undefined, 'Tomorrow’s Friday. The market’s on, so there’ll be another box.'],
    [isMonday(tomorrow) && save.friends.length > 0, 'Tomorrow’s Monday. Somebody’s friend from the stall will be wanting one too.'],
    // Said the day the last of them goes, and not every night after that.
    [inWindow.length > 0 && inWindow.every(key => !save.stock[key]) && save.today.some(({ what }) => what === 'window'), 'Nothing will go from Pat’s window tonight. There’s none of it left in your box.'],
  ]
  return known.filter(([isSo]) => isSo).map(([, words]) => words).slice(0, 2)
}
