import type { BenchId, Delivery, PlasticId, Save, SkillId, Village, WhyNot } from '@ld/little-fixing-core'
import type { At, Wanted } from './wanted'
import { areaName, benchInUse, boxPays, canHaveAFinish, canOrder, copySells, designWords, everyPart, find, findItem, finishesLeft, FOR_THE_STALL, forADay, hasCracked, isDesign, isUnsigned, madeInWords, nextStallDay, noteFor, onTheStep, onTheWay, ownPrinters, partWords, planItIsFor, planWords, plasticsByVan, pounds, ROOM_OF, told, TRAVELLING_LIMIT, uses, weekday, whenItIs, whoseIs, WHY_NOT_WORDS, whyNotGear, whyNotSpool } from '@ld/little-fixing-core'
import { takesPlastic } from './wanted'

/** What the printer page says that is not part of the story. */

const lower = (words: string) => `${words[0]!.toLowerCase()}${words.slice(1)}`

/** "Before it prints, there’s how much room to leave round it." */
export const FIRST: Record<SkillId, string> = {
  fit: 'the matter of how much room to leave round it',
  layer: 'its first layer',
  plate: 'the question of how many will go on at once',
  way: 'the question of which way up',
  shape: 'its shape to draw',
  gears: 'the question of which gears go where',
}

/** Print it, or print them. */
export function itOrThem(village: Village, item: string): 'it' | 'them' {
  return told.isOrAre(partWords[item]?.carry ?? forADay(item)?.carry ?? findItem(village, item).name) === 'are' ? 'them' : 'it'
}

/** Who wants it, in their own words where there are any. */
export function whoWants(village: Village, save: Save, { item, for: whoFor, box, count }: Wanted): string {
  if (whoFor === 'day')
    return forADay(item)!.about
  if (whoFor === 'job') {
    const { clue, comesFrom } = find(village, item)
    // Nobody said it. It is what you saw for yourself, at home.
    if (comesFrom === 'you')
      return `${clue}.`
    return isUnsigned(save, item) ? `“${clue}.” It isn’t signed.` : `“${clue}.” ${whoseIs(village, save, item)}`
  }
  if (!box) {
    const inTheBox = count === 0 ? 'None in the box.' : `${count} in the box.`
    const day = nextStallDay(save)
    return `${isDesign(village, item) ? designWords[item]!.about : day ? `For ${day}’s stall.` : 'For whoever’s asking, on the notice board.'} ${inTheBox}`
  }
  const plan = planItIsFor(box.id)
  if (plan)
    return `“${planWords[plan.id].about}”`
  const { from, note } = noteFor(box)
  return note ? `“${note}” ${from}` : `For ${lower(from)}.`
}

/** What else there is to know before you choose, or nothing. */
export function andAlso(village: Village, save: Save, { item, for: whoFor, box }: Wanted): string | null {
  if (whoFor === 'day')
    return 'It waits by the door till then. If you never get round to it, somebody will lend you one.'
  if (whoFor === 'job')
    return hasCracked(village, save, item) ? `${save.fitted[item]!.plastic} cracked, last time.` : null
  if (!box)
    return sellsFor(village, save, item)
  const others = box.pieces.length - 1
  return `${others > 0 ? `In a box with ${others} other${others === 1 ? '' : 's'}. ` : ''}${pounds(boxPays(box))} once it’s posted.`
}

/** What goes on the ticket, and what a third more would be when there is something on the rack to print it in. */
function sellsFor(village: Village, save: Save, item: string): string {
  const [finish] = canHaveAFinish(village, save, item, FOR_THE_STALL) ? finishesLeft(village, save) : []
  const inAFinish = finish ? `, or ${pounds(copySells(village, { item, finish: finish.id }))} in a finish` : ''
  return `They sell for ${pounds(findItem(village, item).sells)}${inAFinish}.`
}

/** "Takes 1 hour 10 minutes", how much of a spool when it is a lot, and which piece when there are eight. */
export function takes(village: Village, minutes: number, { item, for: whoFor, count }: Wanted): string {
  const { pieces } = everyPart(village).find(({ id }) => id === item) ?? {}
  const piece = whoFor === 'job' && pieces ? `Piece ${pieces - count + 1} of ${pieces}. ` : ''
  const plastic = uses(findItem(village, item))
  return `${piece}Takes ${told.howLong(minutes)}${plastic > 1 ? `, and ${plastic} prints’ worth` : ''}.`
}

/** Who has more of a plastic, in the few words that fit under its name. */
export function whereSold(village: Village, save: Save, plastic: PlasticId): string {
  const reason = whyNotSpool(village, save, plastic)
  const { soldBy } = village.plastics.find(({ id }) => id === plastic)!
  if (soldBy === 'Pat')
    return 'Pat sells it'
  if (reason === 'shut')
    return 'Sold at the harbour'
  return reason === 'not-yet' ? 'Dov can’t get to it yet' : 'Dov sells it'
}

/** A few words to look at, and the same thing said in full. */
export interface Coming {
  inShort: string
  aloud: string
}

/** "due Thu", with the day as the clock has it, or "on your step" once it is, for a plastic the van is bringing. */
export function comingWords(save: Save, plastic: PlasticId): Coming | null {
  const has = ({ spools }: Delivery) => (spools[plastic] ?? 0) > 0
  if (onTheStep(save).some(has))
    return { inShort: 'on your step', aloud: 'on your step' }
  const next = onTheWay(save).find(has)
  return next ? { inShort: next.day === save.day ? 'due tonight' : `due ${weekday(next.day)}`, aloud: `due ${whenItIs(save.day, next)}` } : null
}

/**
 * Which counter has more of a plastic. Null for one you could send for, because "Order some" is right beside it, and
 * without a line each there is room for all five and the button at once.
 */
export function whereMore(village: Village, save: Save, plastic: PlasticId): string | null {
  const isByVan = canOrder(save) && plasticsByVan(village, save).some(({ id }) => id === plastic)
  return isByVan ? null : whereSold(village, save, plastic)
}

/** Beside its name in a list of things to print. */
export function shortReason(village: Village, { bench }: At, { item, plate }: Wanted, reason: WhyNot): string | null {
  switch (reason) {
    case 'not-measured': return 'Not measured yet'
    case 'too-big': return !plate && bench && !findItem(village, item).big ? 'Too long for this printer' : 'Needs a large printer'
    case 'no-plastic': return 'Not enough plastic'
    default: return null
  }
}

/** Why it cannot be printed, in a line. */
export function whyNotWords(village: Village, save: Save, at: At, wanted: Wanted, reason: WhyNot): string {
  const { bench } = at
  const { item, plate } = wanted
  switch (reason) {
    case 'busy': return stillAt(village, save, bench) ?? WHY_NOT_WORDS.busy
    case 'not-measured': return `Measure ${partWords[item]!.thing} first. The printer isn’t going anywhere.`
    case 'too-big': return plate ? 'That was laid out for a large printer. It won’t go on this one.' : tooBig(village, save, item, bench)
    case 'no-plastic': return notEnough(village, save, at, wanted)
    case 'quiet': return WHY_NOT_WORDS.quiet
  }
}

/** The travelling printer has made something at another bench, and stays there until you fetch it. */
function stillAt(village: Village, save: Save, bench?: BenchId): string | null {
  const other = benchInUse(save)
  return bench && other && other !== bench ? `It’s still at ${lower(areaName(village, other))}, with what it made last. Fetch that first.` : null
}

function tooBig(village: Village, save: Save, item: string, bench?: BenchId): string {
  const { big, minutes } = findItem(village, item)
  if (bench && !big && minutes > TRAVELLING_LIMIT)
    return 'That’s over an hour’s work, and this one only does small things. Print it at home.'
  if (save.printers.some(({ kind }) => kind === 'large'))
    return 'That needs the large printer.'
  switch (whyNotGear(village, save, 'large-printer')) {
    case 'no-room': return 'That needs a large printer, and somewhere bigger to put one.'
    case 'not-yet': return 'That needs a large printer. Dov can get you one, once his reel has a handle.'
    case 'shut': return 'That needs a large printer.'
    default: return 'That needs a large printer. Dov sells them.'
  }
}

function notEnough(village: Village, save: Save, at: At, wanted: Wanted): string {
  const { plastic, finish, needed } = takesPlastic(village, save, at, wanted)
  if (finish)
    return `There isn’t enough ${madeInWords(village, { plastic: plastic!, finish })} left for all of it. It can wait for more, or you can take it apart.`
  if (!plastic)
    return needed > 1 ? `It takes ${needed} prints’ worth, and no spool has that much left. Pat sells them.` : 'You’re out of plastic. Have a word with Pat.'
  return `There isn’t enough ${plastic} left. ${whereSold(village, save, plastic)}.`
}

/** What a copy to sell is made in, and why. */
export function samePlastic(village: Village, item: string): string {
  return everyPart(village).some(({ id }) => id === item) ? 'The same as the first one' : 'The usual for these'
}

/** Whether the other printers where you work are busy, so you know why this is the one to use. One line, under all five plastics. */
export function othersBusy(save: Save, printer: string): string | null {
  const busy = ownPrinters(save).flatMap(({ id, job }, index) => job && id !== printer ? [`Printer ${index + 1} is busy for ${told.howLong(job.left)}`] : [])
  if (busy.length === 0)
    return null
  return `${busy.length === 1 ? busy[0] : `${busy.length} of the others are busy`}.`
}

/** Something in sight of each bench, for a job that belongs somewhere else. */
const BY_BENCH: Record<BenchId, string> = {
  'harbour': 'the boats',
  'allotments': 'the marrow',
  'station': 'the platform',
  'observatory': 'the dome',
  'much-rattling': 'the viaduct',
  'nether-creak': 'the pond',
  'great-wobbling': 'the café',
}

/** What you are standing next to: the broken thing itself, when it is out here with you. */
export function nextTo(bench: BenchId, item: string): string {
  return ROOM_OF[item] === bench ? partWords[item]!.thing : BY_BENCH[bench]
}
