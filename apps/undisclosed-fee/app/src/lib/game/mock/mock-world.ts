import type { DayPlay, GameConfig, PublicPerson, Question } from '@ld/undisclosed-fee-core'
import { seedContent } from '@ld/undisclosed-fee-content'
import { DEFAULT_CONFIG, gameDay, slotForDay } from '@ld/undisclosed-fee-core'
import { mockStorage } from '@/lib/platform/mock-storage'
import { useAuthStore } from '@/stores/auth.store'

// The mock's world: the seed content, a clock that playtest tools can move, and one save per signed-in user. Mock
// mode only (development, tests, the offline playtest build): it holds every answer, so a live build never loads it.

export const config: GameConfig = DEFAULT_CONFIG
export const people = new Map<string, PublicPerson>(seedContent.people.map(person => [person.id, person]))
export const questions = new Map<string, Question>(seedContent.questions.map(question => [question.id, question]))
const slots = new Map(seedContent.matchdays.map(day => [day.slot, day.questions]))

export const CLOCK_KEY = 'uf-mock-clock'

export class MockRuleError extends Error {
  constructor(message: string, readonly status = 400, readonly code = 'refused') {
    super(message)
  }
}

export function clockOffset(): number {
  return Number(mockStorage().getItem(CLOCK_KEY) ?? 0)
}

export function advanceClock(ms: number) {
  mockStorage().setItem(CLOCK_KEY, String(clockOffset() + ms))
}

export function now(): number {
  return Date.now() + clockOffset()
}

export function questionIdsFor(day: string): string[] {
  return slots.get(slotForDay(day, slots.size))!
}

export interface MockLeague {
  id: string
  name: string
  inviteCode: string
  /** User ids: the player's own id, or `mate:<id>` for a computer mate. */
  members: Array<{ userId: string, role: 'admin' | 'member', since: number }>
}

export interface MockWorld {
  name: string | null
  usualPlayMinute: number | null
  plays: Record<string, DayPlay & { questionIds: string[] }>
  /** Closed days played late as a past day, by day. They count for nothing: no table or profile reads them. */
  pastPlays: Record<string, DayPlay & { questionIds: string[] }>
  leagues: MockLeague[]
  /** `${leagueId}:${signingKey}` to emoji, for the player's own reactions. */
  reactions: Record<string, string>
  nudges: string[]
  reports: Array<{ day: string, index: number, typed: string, why?: string }>
  /** Days on which the mates were told to play at once (a playtest tool). */
  matesNow: string[]
  nextId: number
}

function key() {
  return `uf-mock-world:${useAuthStore.getState().userId ?? 'anonymous'}`
}

export function selfId(): string {
  return useAuthStore.getState().userId ?? 'anonymous'
}

function emptyWorld(): MockWorld {
  return { name: null, usualPlayMinute: null, plays: {}, pastPlays: {}, leagues: [], reactions: {}, nudges: [], reports: [], matesNow: [], nextId: 1 }
}

/** The save, with anything a save from an older build lacks filled in: a playtester's game survives an update. */
export function load(): MockWorld {
  const raw = mockStorage().getItem(key())
  return raw ? { ...emptyWorld(), ...JSON.parse(raw) as Partial<MockWorld> } : emptyWorld()
}

export function save(world: MockWorld) {
  mockStorage().setItem(key(), JSON.stringify(world))
}

export function today(): string {
  return gameDay(now())
}
