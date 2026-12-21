import type { GameConfig } from './config'
import { localDay, localInstant } from '@ld/utils/date/local-time'
import { hasBlockedWord } from '@ld/utils/string/word-filter'
import { GameRuleError } from './errors'
import { leagueName } from './league-names'

// Crews: players who have reached Park League 1 band together, up to 20 to a crew. This is the social layer (who belongs,
// who leads, who may join and when); the weekly crew games build on it. Pure: the api decides with these rules and
// the app shows the same answers before it asks.

export type CrewJoinMode = 'open' | 'request' | 'invite'
export type CrewRole = 'leader' | 'officer' | 'member'
export const CREW_JOIN_MODES: readonly CrewJoinMode[] = ['open', 'request', 'invite']
export const CREW_ROLES: readonly CrewRole[] = ['leader', 'officer', 'member']

/** A crew as anyone may see it: in the finder, or on an invite. Never the invite code or who is in it. */
export interface CrewCard {
  id: string
  name: string
  motto: string
  crest: number
  kitPrimary: string
  kitSecondary: string
  joinMode: CrewJoinMode
  members: number
  /** The average of its members' line-up scores, to one decimal. */
  strength: number
  /** Coins the members have given to the crew treasury, in all. */
  treasury?: number
}

/** Someone in the crew, or asking to join it, as the crew sees them: their club, not their account. */
export interface CrewMemberView {
  /** The membership's id: what leave, remove, promote and answer act on. */
  id: string
  clubName: string
  crest: number
  kitPrimary: string
  kitSecondary: string
  tier: number
  lineupScore: number
  role: CrewRole
  /** When they joined, or asked to (a request). */
  since: number
  self: boolean
}

/** One of the crew's set messages on its wall: there is no chat, only these. */
export interface CrewShout {
  id: string
  /** Which of the config's messages. */
  shout: string
  text: string
  clubName: string
  at: number
  self: boolean
}

export interface MyCrew {
  crew: CrewCard & { inviteCode: string | null }
  members: CrewMemberView[]
  /** Requests to join, for the leader and officers; empty for everyone else. */
  requests: CrewMemberView[]
  role: CrewRole
  /** The crew's wall, newest first. Older saves and answers have none. */
  wall?: CrewShout[]
}

/** What a player can report a crew for. A report goes to the admins, never to the crew. */
export const CREW_REPORT_REASONS = ['crew-name', 'club-name', 'cheating', 'other'] as const
export type CrewReportReason = (typeof CREW_REPORT_REASONS)[number]
export const isReportReason = (value: unknown): value is CrewReportReason => typeof value === 'string' && (CREW_REPORT_REASONS as readonly string[]).includes(value)

export type CrewLock = 'guest' | 'no-club' | 'league'

/** What the crew screen needs: whether crews are open to this player, their crew, and the requests they have made. */
export interface CrewStatus {
  locked: CrewLock | null
  /** The tier crews open at, for "Reach Park League 1". */
  unlockTier: number
  crew: MyCrew | null
  /** Crews this player has asked to join and not heard back from. */
  asked: CrewCard[]
  /** When they may join a crew again, after leaving one this week; null when they may now. */
  joinFrom: number | null
  /** When their club is old enough to join or make a crew (`crews.minClubHours`); null when it is. */
  ageFrom?: number | null
}

/**
 * The answer to a request to join: the crew status, and why it was turned down when the asker can no longer join (they
 * joined another crew, or changed crew this week). The request is cleared either way.
 */
export interface CrewAnswer extends CrewStatus {
  refused?: { code: 'crew-taken', message: string }
}

/** Whether a club has reached the league crews open at. */
export function crewsUnlocked(tier: number, config: Pick<GameConfig, 'crews'>): boolean {
  return tier >= config.crews.unlockTier
}

/** The name of the league crews open at: "Park League 1". */
export function crewUnlockName(config: Pick<GameConfig, 'crews' | 'league'>): string {
  return leagueName(config.crews.unlockTier, config)
}

/** Days are numbered from a Thursday (1 January 1970); crew weeks start on Monday, day 4. */
const MONDAY_SHIFT = 3

type Crews = Pick<GameConfig, 'crews'>

/** The crew week a moment is in. Weeks run Monday to Sunday in the crews' local time (the UK). */
export function crewWeek(at: number, config: Crews): number {
  return Math.floor((localDay(at, config.crews.clock) + MONDAY_SHIFT) / 7)
}

/** The local day (see `localDay`) a crew week's Monday is. */
export const crewWeekFirstDay = (week: number) => week * 7 - MONDAY_SHIFT

/** When a crew week's day happens, at a local hour: `weekday` 0 is Monday. */
export function crewMoment(week: number, weekday: number, hour: number, config: Crews): number {
  return localInstant(week * 7 - MONDAY_SHIFT + weekday, hour, 0, config.crews.clock)
}

/** When a crew week starts: 00:00 local time on its Monday. */
export function crewWeekStart(week: number, config: Crews): number {
  return crewMoment(week, 0, 0, config)
}

/** The weekday of a moment in the crews' local time, 0 for Monday to 6 for Sunday. */
export function crewWeekday(at: number, config: Crews): number {
  return (localDay(at, config.crews.clock) + MONDAY_SHIFT) % 7
}

/**
 * One change of crew a week: a player who left a crew this week may join another from next Monday. Joining for the
 * first time, or after a week out, is open now. Returns when they may join, or null for now.
 */
export function joinFrom(lastLeftAt: number | null, now: number, config: Crews): number | null {
  if (lastLeftAt === null)
    return null
  const week = crewWeek(lastLeftAt, config)
  return crewWeek(now, config) > week ? null : crewWeekStart(week + 1, config)
}

/**
 * A crew's name, tidied: spaces trimmed and run together, between `nameMin` and `nameMax` long, letters, digits,
 * spaces and a little punctuation only, and no word the filter stops. Throws a rule error a player can read.
 */
export function crewName(raw: unknown, config: Pick<GameConfig, 'crews'>): string {
  const name = typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ') : ''
  const { nameMin, nameMax } = config.crews
  if (name.length < nameMin || name.length > nameMax)
    throw new GameRuleError('crew-name', `A crew name is ${nameMin} to ${nameMax} characters.`)
  if (!/^[\p{L}\p{N}][\p{L}\p{N} '.&-]*$/u.test(name))
    throw new GameRuleError('crew-name', 'Use letters, numbers, spaces and . \' & - only.')
  if (hasBlockedWord(name))
    throw new GameRuleError('crew-words', 'Choose a name without rude words. Everyone in the game can see it.')
  return name
}

/** A motto, tidied and cut to `mottoMax`, with no word the filter stops. */
export function crewMotto(raw: unknown, config: Pick<GameConfig, 'crews'>): string {
  const motto = (typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ') : '').slice(0, config.crews.mottoMax)
  if (hasBlockedWord(motto))
    throw new GameRuleError('crew-words', 'Choose a motto without rude words. Everyone in the game can see it.')
  return motto
}

/**
 * Crews are for clubs that have played a while, so a throwaway account cannot join to spoil one: when a club founded
 * at `foundedAt` may join or make a crew, or null for now. A club from before founding times were kept may join.
 */
export function crewAgeFrom(foundedAt: number | null, now: number, config: Pick<GameConfig, 'crews'>): number | null {
  if (foundedAt === null)
    return null
  const from = foundedAt + config.crews.minClubHours * 3_600_000
  return now >= from ? null : from
}

/** The key two names that only differ in case or spacing share, so no two crews look alike. */
export const crewNameKey = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

export function isJoinMode(value: unknown): value is CrewJoinMode {
  return typeof value === 'string' && (CREW_JOIN_MODES as readonly string[]).includes(value)
}

/** A crew's strength: its members' line-up scores averaged, to one decimal. 0 for a crew with nobody in it. */
export function crewStrength(scores: readonly number[]): number {
  if (scores.length === 0)
    return 0
  return Math.round((scores.reduce((sum, score) => sum + score, 0) / scores.length) * 10) / 10
}

/** Who may do what to whom. The leader manages everyone; an officer manages ordinary members; nobody manages themself. */
export function canManage(actor: CrewRole, target: CrewRole): boolean {
  if (actor === 'leader')
    return target !== 'leader'
  return actor === 'officer' && target === 'member'
}

/** Whether a role may answer requests and see the invite code. */
export const canInvite = (role: CrewRole) => role === 'leader' || role === 'officer'

/**
 * Who leads when the leader goes: the officer who joined first, else the member who joined first. Ties go to the
 * lower id, so every server agrees. Null when nobody is left.
 */
export function successor<T extends { id: string, role: CrewRole, since: number }>(members: readonly T[]): T | null {
  const order = (a: T, b: T) => a.since - b.since || a.id.localeCompare(b.id)
  const officers = members.filter(member => member.role === 'officer').sort(order)
  return officers[0] ?? [...members].filter(member => member.role !== 'leader').sort(order)[0] ?? null
}

/**
 * The finder's order: crews with room, closest in strength to the player's own line-up score first, then bigger crews
 * (more company), then by name. A full crew, or an invite-only one, is never shown.
 */
export function rankCrews<T extends Pick<CrewCard, 'name' | 'joinMode' | 'members' | 'strength'>>(crews: readonly T[], score: number, config: Pick<GameConfig, 'crews'>): T[] {
  return crews
    .filter(crew => crew.joinMode !== 'invite' && crew.members < config.crews.maxMembers)
    .sort((a, b) => Math.abs(a.strength - score) - Math.abs(b.strength - score) || b.members - a.members || a.name.localeCompare(b.name))
}

/** The crew "find me a crew" puts a player in: the best-ranked open one with room, or none (make a new one). */
export function pickCrewFor<T extends Pick<CrewCard, 'name' | 'joinMode' | 'members' | 'strength'>>(crews: readonly T[], score: number, config: Pick<GameConfig, 'crews'>): T | null {
  return rankCrews(crews.filter(crew => crew.joinMode === 'open'), score, config)[0] ?? null
}
