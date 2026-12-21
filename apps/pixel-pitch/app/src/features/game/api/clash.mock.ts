import type { ClashEntrant, ClashGoes, ClashRecord, ClashView } from '@ld/pixel-pitch-core'
import type { CrewApi } from './crew-api.types'
import type { ClashCalls, MockCrew, MockSave } from './crew.mock'
import { advanceClash, arcadeClosesAt, canPairClash, claimClashChest, clashCabinet, clashGoSeed, clashKey, clashResult, clashView, crewMoment, crewStrength, crewWeek, crewWeekday, DEFAULT_CONFIG, evenSnapshot, finishClashGo, goCounts, goStart, houseCrew, houseEntrants, houseGoes, memberDuels, OPEN_GO, startClashGo, treasuryLevel } from '@ld/pixel-pitch-core'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { answerRequests, fail, load, membersOf, myTreasury, requireCrew, save, self, SELF, weekKey } from './crew.mock'
import { mockClubSnapshot, mockGameAction, mockNow } from './game.mock'

// The Crew Clash in the browser, for development, Playwright and the offline playtest build: the player's crew plays
// a house crew made to match it, every week, with the same core rules the api uses. The player's line-up is the one
// they have when a day is drawn or kicks off (the mock keeps no history), and crew-mates have seeded arcade goes.

const config = DEFAULT_CONFIG

/** One crew's week of the Crew Clash in the mock: always against a house crew, made to match it when first looked at. */
export interface MockClashWeek {
  crewId: string
  record: ClashRecord
  members: number
  strength: number
  claimed: boolean
}

/** Our side: the player at their line-up now, and the computer crew-mates at theirs. */
function clashEntrants(data: MockSave, crew: MockCrew): ClashEntrant[] {
  const others = crew.others.map((member): ClashEntrant => ({ id: member.id, clubName: member.clubName, joinedAt: member.since, leftAt: null, lineupAt: () => evenSnapshot('1-2-1', member.lineupScore) }))
  const me = data.mine?.crewId === crew.id ? self(data) : null
  return me ? [{ id: SELF, clubName: me.clubName, joinedAt: me.since, leftAt: null, lineupAt: () => mockClubSnapshot() }, ...others] : others
}

const houseOf = (entry: MockClashWeek) => houseCrew({ id: entry.crewId, members: entry.members, strength: entry.strength }, entry.record.week, config)

/**
 * The goes our side has had: the player's own, and seeded ones for crew-mates on each arcade day that has begun, in
 * the same range as the house crew's, so the player's own go is what tips the day.
 */
function ourGoes(entry: MockClashWeek, crew: MockCrew, now: number): ClashGoes {
  const { houseArcadeLow: low, houseArcadeHigh: high } = config.crews.pairing
  const goes: ClashGoes = {}
  for (const weekday of config.crews.clash.arcadeWeekdays) {
    if (now < crewMoment(entry.record.week, weekday, 0, config))
      continue
    const rng = createRng(hashSeed('mock-clash-go', crew.id, entry.record.week, weekday))
    goes[weekday] = { ...Object.fromEntries(crew.others.map(member => [member.id, { score: Math.round(low + rng.next() * (high - low)), max: 100 }])), ...entry.record.goes.home[weekday] }
  }
  return goes
}

/** The crew's week, brought up to `now`: earlier weeks first, this one made (if the crew is big enough) and played. */
function clashWeekOf(start: MockSave, crew: MockCrew, now: number) {
  let data = start
  const week = crewWeek(now, config)
  const advance = (entry: MockClashWeek): MockClashWeek => ({ ...entry, record: advanceClash(entry.record, clashEntrants(data, crew), houseEntrants(houseOf(entry)), now, config) })
  const put = (entry: MockClashWeek) => {
    data = { ...data, clashWeeks: { ...data.clashWeeks, [weekKey(crew.id, entry.record.week)]: entry } }
  }
  for (const old of Object.values(data.clashWeeks ?? {}).filter(item => item.crewId === crew.id && item.record.week < week))
    put(advance(old))
  let entry = data.clashWeeks?.[weekKey(crew.id, week)] ?? null
  const members = membersOf(crew, data)
  if (!entry && canPairClash(week, now, config) && members.length >= config.crews.minMembers) {
    const key = clashKey(week, crew.id, 'house', null)
    entry = { crewId: crew.id, members: members.length, strength: crewStrength(members.map(member => member.lineupScore)), claimed: false, record: { key, week, step: 'house', kind: 'house', pairedAt: now, days: {}, goes: { home: {}, away: {} } } }
  }
  if (entry) {
    entry = advance(entry)
    put(entry)
  }
  const previous = data.clashWeeks?.[weekKey(crew.id, week - 1)] ?? null
  return { data, entry, previous, waiting: entry ? null : members.length < config.crews.minMembers ? { members: members.length, needed: config.crews.minMembers } : null }
}

function clashViewOf(data: MockSave, crew: MockCrew, entry: MockClashWeek, now: number): ClashView {
  const house = houseOf(entry)
  return clashView({
    record: { ...entry.record, goes: { home: ourGoes(entry, crew, now), away: houseGoes(house, entry.record.key, config) } },
    side: 'home',
    us: { id: crew.id, name: crew.name, crest: crew.crest, kitPrimary: crew.kitPrimary, kitSecondary: crew.kitSecondary },
    them: { id: house.id, name: house.name, crest: house.crest, kitPrimary: house.kitPrimary, kitSecondary: house.kitSecondary },
    home: clashEntrants(data, crew),
    away: houseEntrants(house),
    selfIds: [SELF],
    activeId: data.mine?.crewId === crew.id ? SELF : null,
    claimed: entry.claimed,
    now,
    config,
  })
}

function clashCrewOrFail(data: MockSave) {
  if (!data.mine)
    throw fail('crew-none', 'Join a crew to play the Crew Clash.')
  return requireCrew(data, data.mine.crewId)
}

export const clashCalls: Pick<CrewApi, ClashCalls> = {
  async clashView() {
    const now = mockNow()
    const start = answerRequests(load(), now)
    const crew = clashCrewOrFail(start)
    const { data, entry, previous, waiting } = clashWeekOf(start, crew, now)
    save(data)
    return { asOf: now, current: entry ? clashViewOf(data, crew, entry, now) : null, previous: previous ? clashViewOf(data, crew, previous, now) : null, waiting }
  },
  async startClashGo() {
    const now = mockNow()
    const start = load()
    const crew = clashCrewOrFail(start)
    const { data, entry } = clashWeekOf(start, crew, now)
    save(data)
    if (!entry)
      throw fail('clash-none', 'Your crew has no Clash this week.')
    const weekday = crewWeekday(now, config)
    const day = entry.record.goes.home[weekday] ?? {}
    let begun = false
    const response = await mockGameAction((ctx) => {
      const go = goStart(day[SELF], ctx.state.ticket, clashGoSeed(entry.record.key, entry.record.week, weekday, clashCabinet(entry.record.week, weekday)))
      if (go === 'played')
        throw fail('clash-played', day[SELF]?.open ? 'You started today\'s go and left it, so it counts 0.' : 'You have had today\'s go. The next arcade day is on its way.')
      if (go === 'resume')
        return { state: ctx.state }
      begun = true
      return startClashGo(ctx, entry.record.key, entry.record.week)
    })
    if (begun) {
      const record = { ...entry.record, goes: { ...entry.record.goes, home: { ...entry.record.goes.home, [weekday]: { ...day, [SELF]: OPEN_GO } } } }
      save({ ...load(), clashWeeks: { ...data.clashWeeks, [weekKey(crew.id, entry.record.week)]: { ...entry, record } } })
    }
    return response
  },
  async finishClashGo(taps) {
    const response = await mockGameAction(ctx => finishClashGo(ctx, taps))
    const start = load()
    const crew = clashCrewOrFail(start)
    const { data, entry } = clashWeekOf(start, crew, mockNow())
    const day = entry?.record.goes.home[response.weekday] ?? {}
    const recorded = Boolean(entry) && entry!.record.week === response.week && response.startedAt < arcadeClosesAt(response.week, response.weekday, config) && Boolean(day[SELF]?.open)
    if (recorded) {
      const record = { ...entry!.record, goes: { ...entry!.record.goes, home: { ...entry!.record.goes.home, [response.weekday]: { ...day, [SELF]: response.go } } } }
      save({ ...data, clashWeeks: { ...data.clashWeeks, [weekKey(crew.id, response.week)]: { ...entry!, record } } })
    }
    else {
      save(data)
    }
    return { ...response, counted: recorded && goCounts(response.go) }
  },
  async claimClashChest(week) {
    const now = mockNow()
    const start = load()
    const crew = clashCrewOrFail(start)
    const { data } = clashWeekOf(start, crew, now)
    const entry = data.clashWeeks?.[weekKey(crew.id, week)]
    const result = entry ? clashResult(entry.record, 'home', now, config) : null
    if (!entry || !result)
      throw fail('clash-no-chest', 'The chest opens at full time on Sunday.')
    const mine = memberDuels(entry.record, 'home', [SELF])
    if (mine.played === 0)
      throw fail('clash-no-chest', 'The chest is for the members who played a duel this week.')
    if (entry.claimed)
      throw fail('clash-claimed', 'You have taken this chest.')
    const response = await mockGameAction(ctx => claimClashChest(ctx, result, entry.record.step, mine.wins, week, treasuryLevel(myTreasury(), config).chestBonus))
    save({ ...data, clashWeeks: { ...data.clashWeeks, [weekKey(crew.id, week)]: { ...entry, claimed: true } } })
    return response
  },
}
