import type { JarRecord } from '@ld/mother-dough-core'
import type { KeeperDoc } from './data'
import { DAY, HOUR, livingUntil, readRecord } from '@ld/mother-dough-core'
import { date, refuse } from './data'

/** The furthest apart two places' clocks are, so a phone's own date can be a day either side of the server's. */
const FURTHEST_AHEAD = 14 * HOUR

/** The date on somebody's phone, if it can be the date anywhere just now. The server's, if it can't. */
export function dayThere(said: unknown, now: number): string {
  const dates = [now, now - DAY, now + FURTHEST_AHEAD].map(at => date(at).slice(0, 10))
  return dates.find(day => day === said) ?? dates[0]!
}

/** Reads a jar a phone has sent. Nothing in it can have happened later than now, whatever the phone's clock says. */
export function requireRecord(sent: unknown, now: number): JarRecord {
  const record = readRecord(sent)
  if (!record)
    throw refuse('bad-jar', 'That isn’t a jar.')
  const { jar } = record
  return {
    ...record,
    lastFedAt: Math.min(record.lastFedAt, now),
    jar: { ...jar, fedAt: Math.min(jar.fedAt, now), ...jar.fridgeSince === undefined ? {} : { fridgeSince: Math.min(jar.fridgeSince, now) } },
  }
}

/** A jar as a keeper's row has it: whole, and with the parts the family sees in columns of their own. */
export function columnsOf(record: JarRecord): Pick<KeeperDoc, 'record' | 'look' | 'town' | 'livingUntil'> {
  return { record, look: record.look, town: record.town, livingUntil: date(livingUntil({ lastFedAt: record.lastFedAt, fridgeSince: record.jar.fridgeSince })) }
}
