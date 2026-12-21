import type { CrewCard, CrewJoinMode, CrewLock, CrewMemberView, CrewRole, CrewStatus, MyCrew } from '@ld/pixel-pitch-core'
import type { MockClashWeek } from './clash.mock'
import type { CrewApi } from './crew-api.types'
import type { MockSuperWeek } from './super.mock'
import { BASE_KITS, canInvite, canManage, CREST_COUNT, crewMotto, crewName, crewNameKey, crewStrength, crewsUnlocked, crewUnlockName, DEFAULT_CONFIG, GameRuleError, giveToTreasury, isJoinMode, joinFrom, NATIONS, pickCrewFor, rankCrews, successor } from '@ld/pixel-pitch-core'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { isPlaytestBuild, mockStorage } from '@/lib/platform/mock-storage'
import { useAuthStore } from '@/stores/auth.store'
import { mockWall } from './crew-wall.mock'
import { mockClubForCrews, mockCrewKey, mockGameAction, mockNow } from './game.mock'

// The crew actions in the browser, for development, Playwright and the offline playtest build, where there is no
// server and nobody else. Computer crews fill the finder, each with computer crew-mates rated around the player, so a
// crew can be found, joined, run and left on one phone. The rules are the api's, from @ld/pixel-pitch-core; a request
// to join is answered by the computer leader a minute later.

const config = DEFAULT_CONFIG
const ANSWER_AFTER_MS = 60_000

type MockMember = Omit<CrewMemberView, 'self'>

export interface MockCrew {
  id: string
  name: string
  motto: string
  crest: number
  kitPrimary: string
  kitSecondary: string
  joinMode: CrewJoinMode
  inviteCode: string
  /** Everyone but the player. */
  others: MockMember[]
  closed?: boolean
  /** Coins given to the crew treasury, in all. */
  treasury?: number
}

export interface MockSave {
  crews: MockCrew[]
  mine: { crewId: string, role: CrewRole, since: number } | null
  asked: Array<{ crewId: string, at: number }>
  lastLeftAt: number | null
  next: number
  /** By `crewId:week`. Saves from before the Super Computer have none. */
  superWeeks?: Record<string, MockSuperWeek>
  /** Each crew's next Mark. */
  marks?: Record<string, number>
  /** By `crewId:week`. Saves from before the Crew Clash have none. */
  clashWeeks?: Record<string, MockClashWeek>
}

const CREW_WORDS = ['Ultras', 'Collective', 'Social', 'Old Boys', 'Union', 'Five', 'Squad', 'Society']
const PLACES = ['Kestrel', 'Harbour', 'Moorside', 'Copper', 'Willow', 'Granite', 'Falcon', 'Thistle', 'Lantern', 'Bramble', 'Saltmarsh', 'Ironbridge']
const CLUB_WORDS = ['Athletic', 'Town', 'Rovers', 'United', 'City', 'Wanderers', 'Albion', 'Rangers']
const MODES: CrewJoinMode[] = ['open', 'request', 'open', 'invite', 'open', 'request', 'open', 'open']
const OFFSETS = [-9, -5, -2, 0, 2, 4, 7, 11]
const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ2345679'

const key = mockCrewKey
export const fail = (code: string, message: string) => new GameRuleError(code, message)

function code(seed: string) {
  const rng = createRng(hashSeed('mock-crew-code', seed))
  return Array.from({ length: 6 }, () => CODE_LETTERS[rng.int(0, CODE_LETTERS.length - 1)]).join('')
}

/** The computer crews: eight of them, rated around the player's line-up when they were first looked at. */
function houseCrews(around: number, now: number): MockCrew[] {
  const rng = createRng(hashSeed('mock-crews'))
  return MODES.map((joinMode, index) => {
    const kit = BASE_KITS[index % BASE_KITS.length]
    const size = rng.int(5, 17)
    const centre = Math.max(30, around + OFFSETS[index])
    const others = Array.from({ length: size }, (_, member): MockMember => {
      const lineupScore = Math.round((centre + rng.int(-60, 60) / 10) * 10) / 10
      return {
        id: `cpu-${index}-${member}`,
        clubName: `${rng.pick(PLACES)} ${rng.pick(CLUB_WORDS)}`,
        crest: rng.int(0, CREST_COUNT - 1),
        kitPrimary: BASE_KITS[rng.int(0, BASE_KITS.length - 1)].primary,
        kitSecondary: '#f4f4f4',
        // The stronger the line-up, the higher the league, as it would be for a real player.
        tier: config.crews.unlockTier + (lineupScore >= centre + 3 ? 1 : 0),
        lineupScore,
        role: member === 0 ? 'leader' : member <= 2 ? 'officer' : 'member',
        since: now - rng.int(2, 40) * 86_400_000,
      }
    })
    return { id: `house-${index}`, name: `${NATIONS[index % NATIONS.length]} ${CREW_WORDS[index]}`, motto: '', crest: rng.int(0, CREST_COUNT - 1), kitPrimary: kit.primary, kitSecondary: kit.secondary, joinMode, inviteCode: code(`house-${index}`), others }
  })
}

export function load(): MockSave {
  const raw = mockStorage().getItem(key())
  if (raw)
    return JSON.parse(raw) as MockSave
  return { crews: houseCrews(mockClubForCrews()?.lineupScore ?? 60, mockNow()), mine: null, asked: [], lastLeftAt: null, next: 1 }
}

export function save(data: MockSave) {
  mockStorage().setItem(key(), JSON.stringify(data))
}

/** The coins in the player's crew treasury (0 out of a crew), for the chests' bonus. */
export function myTreasury(): number {
  const data = load()
  const crew = data.mine ? data.crews.find(entry => entry.id === data.mine!.crewId) : undefined
  return crew?.treasury ?? 0
}

function lockOf(): CrewLock | null {
  // The playtest build has no accounts worth making, so a guest there may use crews; anywhere else they need one.
  if (useAuthStore.getState().user?.isAnonymous && !isPlaytestBuild)
    return 'guest'
  const club = mockClubForCrews()
  if (!club)
    return 'no-club'
  return crewsUnlocked(club.tier, config) ? null : 'league'
}

const LOCK: Record<CrewLock, string> = {
  'guest': 'Crews need an account, so your place survives a new phone. Sign up in Settings.',
  'no-club': 'Found your club first.',
  'league': `Crews open at ${crewUnlockName(config)}.`,
}

export function self(data: MockSave): MockMember | null {
  const club = mockClubForCrews()
  if (!club || !data.mine)
    return null
  return { id: 'self', clubName: club.name, crest: club.crest, kitPrimary: club.kitPrimary, kitSecondary: club.kitSecondary, tier: club.tier, lineupScore: club.lineupScore, role: data.mine.role, since: data.mine.since }
}

export function membersOf(crew: MockCrew, data: MockSave): MockMember[] {
  const me = data.mine?.crewId === crew.id ? self(data) : null
  return me ? [me, ...crew.others] : crew.others
}

function cardOf(crew: MockCrew, data: MockSave): CrewCard {
  const members = membersOf(crew, data)
  return { id: crew.id, name: crew.name, motto: crew.motto, crest: crew.crest, kitPrimary: crew.kitPrimary, kitSecondary: crew.kitSecondary, joinMode: crew.joinMode, members: members.length, strength: crewStrength(members.map(member => member.lineupScore)), treasury: crew.treasury ?? 0 }
}

const ROLE_ORDER: Record<CrewRole, number> = { leader: 0, officer: 1, member: 2 }

function myCrew(data: MockSave): MyCrew | null {
  const crew = data.crews.find(entry => entry.id === data.mine?.crewId)
  if (!crew || !data.mine)
    return null
  const members = membersOf(crew, data).map(member => ({ ...member, self: member.id === 'self' })).sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role] || b.lineupScore - a.lineupScore || a.since - b.since)
  return { crew: { ...cardOf(crew, data), inviteCode: canInvite(data.mine.role) ? crew.inviteCode : null }, members, requests: [], role: data.mine.role, wall: mockWall(crew.id, crew.others.map(member => member.clubName), data.mine.since, mockNow()) }
}

/** A computer leader answers a request a minute after it was made: yes, while there is room. */
export function answerRequests(data: MockSave, now: number): MockSave {
  if (data.mine || data.asked.length === 0)
    return data
  const due = data.asked.find(entry => now - entry.at >= ANSWER_AFTER_MS)
  const crew = due && data.crews.find(entry => entry.id === due.crewId && !entry.closed)
  if (!due || !crew || crew.others.length >= config.crews.maxMembers)
    return data
  return { ...data, mine: { crewId: crew.id, role: 'member', since: now }, asked: [] }
}

function status(data: MockSave, now: number): CrewStatus {
  return {
    locked: lockOf(),
    unlockTier: config.crews.unlockTier,
    crew: myCrew(data),
    asked: data.asked.flatMap(entry => data.crews.filter(crew => crew.id === entry.crewId && !crew.closed)).map(crew => cardOf(crew, data)),
    joinFrom: joinFrom(data.lastLeftAt, now, config),
  }
}

/** Runs one write: loads, checks, changes, saves, and answers the status, as the api's actions do. */
async function act(change: (data: MockSave, now: number) => MockSave): Promise<CrewStatus> {
  const now = mockNow()
  const next = change(answerRequests(load(), now), now)
  save(next)
  return status(next, now)
}

function requireFree(data: MockSave, now: number) {
  const lock = lockOf()
  if (lock)
    throw fail(`crew-${lock}`, LOCK[lock])
  if (data.mine)
    throw fail('crew-member', 'You are in a crew already. Leave it first.')
  if (joinFrom(data.lastLeftAt, now, config) !== null)
    throw fail('crew-cooldown', 'You changed crew this week. You can join another from Monday.')
}

export function requireCrew(data: MockSave, crewId: string) {
  const crew = data.crews.find(entry => entry.id === crewId && !entry.closed)
  if (!crew)
    throw fail('crew-missing', 'That crew is not there any more.')
  return crew
}

function joinCrew(data: MockSave, crew: MockCrew, now: number, role: CrewRole = 'member'): MockSave {
  if (crew.others.length + 1 > config.crews.maxMembers)
    throw fail('crew-full', 'That crew is full.')
  return { ...data, mine: { crewId: crew.id, role, since: now }, asked: [] }
}

function mine(data: MockSave) {
  if (!data.mine)
    throw fail('crew-none', 'You are not in a crew.')
  return { crew: requireCrew(data, data.mine.crewId), role: data.mine.role }
}

const withCrew = (data: MockSave, crew: MockCrew): MockSave => ({ ...data, crews: data.crews.map(entry => (entry.id === crew.id ? crew : entry)) })

function makeCrew(data: MockSave, input: { name: string, motto: string, joinMode: CrewJoinMode, crest: number, kitPrimary: string, kitSecondary: string }, now: number): MockSave {
  if (data.crews.some(crew => !crew.closed && crewNameKey(crew.name) === crewNameKey(input.name)))
    throw fail('crew-name-taken', 'Another crew has that name.')
  const crew: MockCrew = { id: `mine-${data.next}`, ...input, inviteCode: code(`mine-${data.next}`), others: [] }
  return joinCrew({ ...data, crews: [...data.crews, crew], next: data.next + 1 }, crew, now, 'leader')
}

export type SuperCalls = 'superView' | 'startSuperGo' | 'finishSuperGo' | 'claimSuperChest'
export type ClashCalls = 'clashView' | 'startClashGo' | 'finishClashGo' | 'claimClashChest'
/** Calls the Super Computer, Clash and wall mocks answer, beside this file's. */
type ElsewhereCalls = SuperCalls | ClashCalls | 'shout' | 'report'

const crewCalls: Omit<CrewApi, ElsewhereCalls> = {
  async status() {
    const now = mockNow()
    const data = answerRequests(load(), now)
    save(data)
    return status(data, now)
  },
  async find(query) {
    const lock = lockOf()
    if (lock)
      throw fail(`crew-${lock}`, LOCK[lock])
    const data = load()
    const score = mockClubForCrews()?.lineupScore ?? 0
    const wanted = crewNameKey(query)
    const cards = data.crews.filter(crew => !crew.closed && crew.id !== data.mine?.crewId && (!wanted || crewNameKey(crew.name).includes(wanted))).map(crew => cardOf(crew, data))
    return { crews: rankCrews(cards, score, config).slice(0, 30), score }
  },
  async preview(code) {
    const crew = load().crews.find(entry => !entry.closed && entry.inviteCode === code.trim().toUpperCase())
    if (!crew)
      throw fail('crew-code', 'That invite code does not open a crew.')
    return { crew: cardOf(crew, load()) }
  },
  create: input => act((data, now) => {
    requireFree(data, now)
    const club = mockClubForCrews()!
    return makeCrew(data, {
      name: crewName(input.name, config),
      motto: crewMotto(input.motto, config),
      joinMode: isJoinMode(input.joinMode) ? input.joinMode : 'open',
      crest: input.crest ?? club.crest,
      kitPrimary: input.kitPrimary ?? club.kitPrimary,
      kitSecondary: input.kitSecondary ?? club.kitSecondary,
    }, now)
  }),
  join: target => act((data, now) => {
    requireFree(data, now)
    if ('code' in target) {
      const crew = data.crews.find(entry => !entry.closed && entry.inviteCode === target.code.trim().toUpperCase())
      if (!crew)
        throw fail('crew-code', 'That invite code does not open a crew.')
      return joinCrew(data, crew, now)
    }
    const crew = requireCrew(data, target.crewId)
    if (crew.joinMode !== 'open')
      throw fail('crew-closed', crew.joinMode === 'request' ? 'This crew takes requests: ask to join.' : 'This crew is invite only.')
    return joinCrew(data, crew, now)
  }),
  findMe: () => act((data, now) => {
    requireFree(data, now)
    const club = mockClubForCrews()!
    const open = data.crews.filter(crew => !crew.closed).map(crew => ({ ...cardOf(crew, data), crew }))
    const pick = pickCrewFor(open, club.lineupScore, config)
    if (pick)
      return joinCrew(data, pick.crew, now)
    return makeCrew(data, { name: crewName(`${club.name.slice(0, config.crews.nameMax - 5).trim()} Crew`, config), motto: '', joinMode: 'open', crest: club.crest, kitPrimary: club.kitPrimary, kitSecondary: club.kitSecondary }, now)
  }),
  ask: crewId => act((data, now) => {
    requireFree(data, now)
    const crew = requireCrew(data, crewId)
    if (crew.joinMode !== 'request')
      throw fail('crew-closed', crew.joinMode === 'open' ? 'This crew is open: join it straight away.' : 'This crew is invite only.')
    if (data.asked.some(entry => entry.crewId === crewId))
      return data
    return { ...data, asked: [...data.asked, { crewId, at: now }] }
  }),
  withdraw: crewId => act(data => ({ ...data, asked: data.asked.filter(entry => entry.crewId !== crewId) })),
  answer: () => act(() => {
    throw fail('crew-row', 'That request is not there any more.')
  }),
  leave: () => act((data, now) => {
    const { crew, role } = mine(data)
    let next: MockCrew = crew
    if (crew.others.length === 0) {
      next = { ...crew, closed: true }
    }
    else if (role === 'leader') {
      const heir = successor(crew.others)
      next = { ...crew, others: crew.others.map(member => (member.id === heir?.id ? { ...member, role: 'leader' as const } : member)) }
    }
    return { ...withCrew(data, next), mine: null, lastLeftAt: now }
  }),
  remove: memberId => act((data) => {
    const { crew, role } = mine(data)
    const target = crew.others.find(member => member.id === memberId)
    if (!target)
      throw fail('crew-row', 'They are not in your crew.')
    if (!canManage(role, target.role))
      throw fail('crew-role', role === 'officer' ? 'Officers can remove members, not officers or the leader.' : 'Only the leader and officers remove members.')
    return withCrew(data, { ...crew, others: crew.others.filter(member => member.id !== memberId) })
  }),
  promote: (memberId, to) => act((data) => {
    const { crew, role } = mine(data)
    if (role !== 'leader')
      throw fail('crew-role', 'Only the leader changes roles.')
    const officers = crew.others.filter(member => member.role === 'officer' && member.id !== memberId).length
    if (to === 'officer' && officers >= config.crews.maxOfficers)
      throw fail('crew-officers', `A crew has ${config.crews.maxOfficers} officers at most.`)
    const others = crew.others.map(member => (member.id === memberId ? { ...member, role: to } : member))
    const next = withCrew(data, { ...crew, others })
    return to === 'leader' ? { ...next, mine: { ...data.mine!, role: officers < config.crews.maxOfficers ? 'officer' : 'member' } } : next
  }),
  async giveToTreasury(coins) {
    const { crew } = mine(load())
    const response = await mockGameAction(ctx => giveToTreasury(ctx, coins))
    const treasury = (crew.treasury ?? 0) + coins
    const data = load()
    save(withCrew(data, { ...requireCrew(data, crew.id), treasury }))
    return { ...response, treasury }
  },
  edit: change => act((data) => {
    const { crew, role } = mine(data)
    if (role !== 'leader')
      throw fail('crew-role', 'Only the leader edits the crew.')
    let next = { ...crew }
    if (change.name !== undefined) {
      const name = crewName(change.name, config)
      if (data.crews.some(entry => entry.id !== crew.id && !entry.closed && crewNameKey(entry.name) === crewNameKey(name)))
        throw fail('crew-name-taken', 'Another crew has that name.')
      next = { ...next, name }
    }
    if (change.motto !== undefined)
      next = { ...next, motto: crewMotto(change.motto, config) }
    if (change.joinMode && isJoinMode(change.joinMode))
      next = { ...next, joinMode: change.joinMode }
    if (change.newCode)
      next = { ...next, inviteCode: code(`${crew.id}:${data.next}`) }
    return { ...withCrew(data, next), next: data.next + 1 }
  }),
}

export const SELF = 'self'
export const weekKey = (crewId: string, week: number) => `${crewId}:${week}`

export const crewApi: Omit<CrewApi, ElsewhereCalls> = crewCalls
