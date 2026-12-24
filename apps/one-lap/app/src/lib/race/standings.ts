import type { ColourId, Crew, DayTable, Pace, RaceLap } from '@ld/one-lap-core'
import type { Sender } from './rival'
import { rankLaps } from '@ld/one-lap-core'
import { SENDER_ID, senderLap } from './rival'

/** Somebody in a table. */
export interface Person {
  id: string
  /** `You`, for you. */
  name: string
  colour: ColourId
  isMe: boolean
  /** Won last week in this group. */
  hasGoldWing: boolean
}

export interface Row extends Person {
  place: number
  lap: RaceLap
}

export interface Standings {
  rows: Row[]
  /** In the group and not in the table yet. */
  notDriven: Person[]
}

/** A mate's lap from a link, unless they are in the table already under their own name. */
function strangers(table: DayTable, sender: Sender | null): Sender[] {
  if (!sender)
    return []
  const isKnown = table.laps.some(lap => lap.steps === sender.steps && lap.changes.length === sender.changes.length && lap.pace === sender.pace)
  return isKnown ? [] : [sender]
}

export function peopleIn(table: DayTable, crew: Crew | null, sender: Sender | null = null): Person[] {
  const ids = new Set([table.me.id, ...(crew?.members.map(member => member.userId) ?? [])])
  const people = table.drivers.filter(driver => ids.has(driver.id)).map(({ id, name, colour }) => ({
    id,
    name: id === table.me.id ? 'You' : name ?? 'Somebody',
    colour,
    isMe: id === table.me.id,
    hasGoldWing: crew?.winners.includes(id) ?? false,
  }))
  return [...people, ...strangers(table, sender).map(({ name, colour }) => ({ id: SENDER_ID, name, colour, isMe: false, hasGoldWing: false }))]
}

/** One day's table: a group's, or with no group just you and whoever sent you a lap. Quickest first. */
export function standingsOf(table: DayTable, crew: Crew | null, pace: Pace, sender: Sender | null = null): Standings {
  const people = peopleIn(table, crew, sender)
  const laps = [...table.laps.filter(lap => !lap.isAfter), ...strangers(table, sender).map(senderLap)].filter(lap => lap.pace === pace)
  const rows = rankLaps(laps).flatMap((lap) => {
    const person = people.find(({ id }) => id === lap.userId)
    return person ? [{ ...person, lap }] : []
  }).map((row, i) => ({ ...row, place: i + 1 }))
  return { rows, notDriven: people.filter(({ id }) => !rows.some(row => row.id === id)) }
}

/** Your best lap of a track at one pace, whether it was driven on the day or since. */
export function myBest(table: DayTable, pace: Pace): RaceLap | null {
  const mine = table.laps.filter(lap => lap.userId === table.me.id && lap.pace === pace)
  return mine.reduce<RaceLap | null>((best, lap) => (best && best.steps <= lap.steps ? best : lap), null)
}

/**
 * The three to show when there is no room for everyone: the top three, or the leader and whoever is just ahead of you if
 * you are further down.
 */
export function shortTable(rows: readonly Row[]): Row[] {
  const mine = rows.findIndex(row => row.isMe)
  return mine < 3 ? rows.slice(0, 3) : [rows[0]!, rows[mine - 1]!, rows[mine]!]
}
