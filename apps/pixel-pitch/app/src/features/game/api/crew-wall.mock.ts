import type { CrewShout, CrewStatus } from '@ld/pixel-pitch-core'
import type { CrewApi } from './crew-api.types'
import { DEFAULT_CONFIG, GameRuleError, isReportReason } from '@ld/pixel-pitch-core'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { mockStorage } from '@/lib/platform/mock-storage'
import { useAuthStore } from '@/stores/auth.store'
import { MOCK_PREFIX, mockClubForCrews, mockNow } from './game.mock'

// The crew wall and reports in the browser and the offline playtest build. The player's own messages are kept; the
// computer crew-mates post now and then, seeded, so the wall looks lived in. A report is kept on the phone: with no
// server, nobody reads it.

const config = DEFAULT_CONFIG
const HOUR = 3_600_000
/** About how often a computer crew-mate posts. */
const MATE_EVERY_HOURS = 7

interface MockWall {
  posts: Array<{ crewId: string, shout: string, at: number }>
  reports: Array<{ crewId: string, reason: string, memberId: string | null, at: number }>
}

const key = () => `${MOCK_PREFIX}wall:${useAuthStore.getState().userId ?? 'anonymous'}`
const fail = (code: string, message: string) => new GameRuleError(code, message)

function load(): MockWall {
  const raw = mockStorage().getItem(key())
  return raw ? JSON.parse(raw) as MockWall : { posts: [], reports: [] }
}

const save = (wall: MockWall) => mockStorage().setItem(key(), JSON.stringify(wall))

/** The wall of the player's crew: their own messages and the crew-mates', since the player joined, newest first. */
export function mockWall(crewId: string, mates: readonly string[], since: number, now: number): CrewShout[] {
  const texts = new Map(config.crews.shouts.map(entry => [entry.id, entry.text]))
  const own = load().posts.filter(post => post.crewId === crewId).map((post, index): CrewShout => ({ id: `own-${index}`, shout: post.shout, text: texts.get(post.shout) ?? '', clubName: mockClubForCrews()?.name ?? 'Your club', at: post.at, self: true }))
  const theirs: CrewShout[] = []
  const slot = Math.floor(now / (MATE_EVERY_HOURS * HOUR))
  for (let back = 0; back < config.crews.wallSize && mates.length > 0; back++) {
    const rng = createRng(hashSeed('mock-wall', crewId, slot - back))
    const at = (slot - back) * MATE_EVERY_HOURS * HOUR + rng.int(0, MATE_EVERY_HOURS * HOUR - 1)
    const shout = rng.pick(config.crews.shouts)
    if (at <= now && at >= since)
      theirs.push({ id: `mate-${slot - back}`, shout: shout.id, text: shout.text, clubName: rng.pick(mates), at, self: false })
  }
  return [...own, ...theirs].sort((a, b) => b.at - a.at).slice(0, config.crews.wallSize)
}

/** The wall's and the reports' calls, answering with the crew status as the api does. */
export function wallCalls(status: () => Promise<CrewStatus>): Pick<CrewApi, 'shout' | 'report'> {
  return {
    async shout(id) {
      const current = await status()
      if (!current.crew)
        throw fail('crew-none', 'You are not in a crew.')
      if (!config.crews.shouts.some(entry => entry.id === id))
        throw fail('crew-shout', 'Pick one of the messages.')
      const wall = load()
      const now = mockNow()
      const last = wall.posts.filter(post => post.crewId === current.crew!.crew.id).at(-1)
      if (last && now - last.at < config.crews.shoutGapMinutes * 60_000)
        throw fail('crew-shout-wait', `One message every ${config.crews.shoutGapMinutes} minutes. Give the others a turn.`)
      save({ ...wall, posts: [...wall.posts, { crewId: current.crew.crew.id, shout: id, at: now }].slice(-config.crews.wallSize) })
      return status()
    },
    async report(input) {
      if (!isReportReason(input.reason))
        throw fail('crew-report', 'Pick what the report is about.')
      const wall = load()
      save({ ...wall, reports: [...wall.reports, { crewId: input.crewId, reason: input.reason, memberId: input.memberId ?? null, at: mockNow() }].slice(-20) })
      return { reported: true as const }
    },
  }
}
