import type { Thing } from '../games/apart'
import type { BreakId } from '../games/breaks'
import type { Showing } from './neat'
import type { AreaId, Save, Village } from './types'
import { isInBits, pull, thingCalled, THINGS } from '../games/apart'
import numbers from '../games/apart.json'
import { dayName, DAYS_IN_A_MONTH } from './calendar'
import { canGo } from './jobs'
import { whatShows } from './neat'
import { isAfterTheLight } from './other-light'
import { rewarded } from './sets'

/**
 * Wednesday is kerb day. Somebody has put something broken outside, with a note on it, and you can take it home and take it
 * to bits. There are twelve, and they come in order, however many Wednesdays you miss: what you leave is there the next
 * time. From the end of August there is a skip by the works as well, with whatever has been left the longest in it.
 */

/** The four places something can be: outside a door, in the skip, under your arm, on the bench. These are the two you take it from. */
export type FoundIn = 'kerb' | 'skip'

/** A month is a week long, so which Wednesday it is counts the months. */
const weekOf = (day: number) => Math.floor((day - 1) / DAYS_IN_A_MONTH)
const isThisWeek = (save: Save, day: number) => day > 0 && weekOf(day) === weekOf(save.day)

const left = ({ apart }: Pick<Save, 'apart'>): Thing[] => THINGS.filter(({ id }) => !apart.taken.includes(id))

export const isWednesday = (day: number): boolean => dayName(day) === numbers.kerbDay

/** The skip is there from this day on, with something in it or not. */
export const isSkipHere = ({ day }: Pick<Save, 'day'>): boolean => day >= numbers.skipFrom

/** One a week, and it is whatever has been waiting the longest. */
export function inTheSkip(save: Save): Thing | null {
  return isSkipHere(save) && !isThisWeek(save, save.apart.skipDay) ? left(save)[0] ?? null : null
}

/** Whose door it is outside: the next one along each week. */
export const doorOnDay = (day: number) => numbers.doors[weekOf(day) % numbers.doors.length]!

/** What is outside somebody’s door today, once you can get out of the gate to see. */
export function onTheKerb(save: Save): Thing | null {
  if (!isWednesday(save.day) || save.apart.kerbDay === save.day || !canGo(save, doorOnDay(save.day).area as AreaId))
    return null
  return left(save)[inTheSkip(save) ? 1 : 0] ?? null
}

/** Whether anybody would put something out on that day, as far as anybody can tell today. The skip has first call on what is left. */
export function isKerbDay(save: Save, day: number): boolean {
  return isWednesday(day) && (day === save.day ? onTheKerb(save) !== null : left(save).length > (inTheSkip({ ...save, day }) ? 1 : 0))
}

/** Under your arm it goes, where it is in the way of nothing. */
export function takeHome(save: Save, from: FoundIn): Save {
  const thing = from === 'kerb' ? onTheKerb(save) : inTheSkip(save)
  if (!thing)
    return save
  const { apart } = save
  return {
    ...save,
    apart: {
      ...apart,
      taken: [...apart.taken, thing.id],
      underArm: [...apart.underArm, thing.id],
      ...(from === 'kerb' ? { kerbDay: save.day } : { skipDay: save.day }),
    },
  }
}

/** Down on the bench in your room. It is also where you find it in the morning, wherever you nodded off. */
export function putDown(save: Save): Save {
  return save.apart.underArm.length === 0 ? save : { ...save, apart: { ...save.apart, underArm: [] } }
}

export const underYourArm = ({ apart }: Save): Thing[] => apart.underArm.flatMap(id => thingCalled(id) ?? [])

/** Whether Bex has put a bench up in your room: from the first thing you bring home, or once there is a tin to stand on it. */
export const isBenchUp = (save: Save): boolean => save.apart.taken.length > 0 || isAfterTheLight(save)

/** Everything waiting on the bench, in the order you found it. The first is the one you are taking to bits. */
export function onTheBench({ apart }: Save): Thing[] {
  return apart.taken.filter(id => !apart.done.includes(id) && !apart.underArm.includes(id)).flatMap(id => thingCalled(id) ?? [])
}

/** Pulls at one piece of whatever is on the bench. What has come away stays away, until another day if you like. */
export function pullOff(save: Save, piece: string): Save {
  const [thing] = onTheBench(save)
  const off = thing ? pull(thing, save.apart.off, piece) : save.apart.off
  return off === save.apart.off ? save : { ...save, apart: { ...save.apart, off: [...off] } }
}

/** You have said why it failed. The right answer gives you its drawing, and what held it together goes in the jar. A wrong one changes nothing. */
export function workOut(save: Save, how: BreakId): Save {
  const [thing] = onTheBench(save)
  const { apart, designs } = save
  if (!thing || !isInBits(thing, apart.off) || thing.failed.how !== how)
    return save
  return {
    ...save,
    apart: { ...apart, off: [], done: [...apart.done, thing.id], jar: apart.jar + numbers.forTheJar },
    designs: designs.includes(thing.design) ? designs : [...designs, thing.design],
  }
}

/** A screw holds up what droops, and packs out or eases off what rattles or sticks. It cannot turn a gear round, mend a snap, or change the size of anything. */
const isCured = (showing: Showing | null | undefined) => showing != null && numbers.putsRight.includes(showing)

/** Something you mended is drooping, rattling or sticking, and there is something in the jar to see to it with. */
export function canPutRight(village: Village, save: Save, part: string): boolean {
  return save.apart.jar > 0 && !save.asked.includes(part) && isCured(whatShows(village, save, part))
}

/**
 * A screw or a spring from the jar, instead of printing it all again. It droops, rattles and sticks no more, and one that was
 * going to give way never will, so it is put right for good, and may be the last thing in its place that was not. Anything else
 * that is wrong with it is as it was. Its hook stays the colour it is: brass is for one that came out right by itself.
 */
export function putRight(village: Village, save: Save, part: string): Save {
  if (!canPutRight(village, save, part))
    return save
  const { mistake, ...rest } = save.fitted[part]!
  const fitted = mistake && !isCured(mistake) ? { ...rest, mistake } : rest
  return rewarded(village, {
    ...save,
    fitted: { ...save.fitted, [part]: { ...fitted, isSteady: true } },
    cracks: save.cracks.filter(crack => crack.part !== part),
    apart: { ...save.apart, jar: save.apart.jar - 1 },
  })
}
