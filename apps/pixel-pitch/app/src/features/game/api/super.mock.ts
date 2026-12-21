import type { CrewGo, SuperMember, SuperSettlement, SuperView, SuperWeekView } from '@ld/pixel-pitch-core'
import type { CrewApi } from './crew-api.types'
import type { MockCrew, MockSave, SuperCalls } from './crew.mock'
import { claimSuperChest, crewWeek, DEFAULT_CONFIG, evenSnapshot, finishSuperGo, goCounts, goStart, markName, OPEN_GO, settleSuper, startSuperGo, superChest, superComputer, superGoSeed, superSchedule, superStanding, treasuryLevel } from '@ld/pixel-pitch-core'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { answerRequests, fail, load, membersOf, myTreasury, requireCrew, save, self, SELF, weekKey } from './crew.mock'
import { mockClubSnapshot, mockGameAction, mockNow } from './game.mock'

// The Super Computer Clash in the browser, for development, Playwright and the offline playtest build, with the same
// core rules the api uses: computer crew-mates with seeded goes, the player's go recorded the moment it starts, and
// the week settled a few minutes after kick-off.

const config = DEFAULT_CONFIG

/** One crew's week of the Super Computer in the mock. Only the player's own go is kept: the computer's are seeded. */
export interface MockSuperWeek {
  crewId: string
  week: number
  mark: number
  go: CrewGo | null
  settled: SuperSettlement | null
  claimed: boolean
}

/** Everyone in the crew as the week sees them: the player (their line-up now) and the computer crew-mates. */
function superMembers(data: MockSave, crew: MockCrew, entry: MockSuperWeek): SuperMember[] {
  const rng = createRng(hashSeed('mock-super-go', crew.id, entry.week))
  const others: SuperMember[] = crew.others.map(member => ({
    id: member.id,
    owner: member.id,
    clubName: member.clubName,
    joinedAt: member.since,
    leftAt: null,
    lineup: evenSnapshot('1-2-1', member.lineupScore),
    // Computer crew-mates have their go too, some better than others.
    arcade: { score: Math.round((0.4 + rng.next() * 0.55) * 100), max: 100 },
  }))
  const me = data.mine?.crewId === crew.id ? self(data) : null
  const lineup = mockClubSnapshot()
  return me ? [{ id: SELF, owner: SELF, clubName: me.clubName, joinedAt: me.since, leftAt: null, lineup, arcade: entry.go }, ...others] : others
}

function settleWeek(data: MockSave, entry: MockSuperWeek): MockSave {
  const crew = data.crews.find(item => item.id === entry.crewId)
  if (!crew)
    return data
  const settled = settleSuper(crew.id, superMembers(data, crew, entry), superComputer(entry.mark, entry.week, config), config)
  const marks = { ...data.marks, ...(settled.beaten ? { [crew.id]: Math.max(data.marks?.[crew.id] ?? 1, entry.mark + 1) } : {}) }
  return { ...data, marks, superWeeks: { ...data.superWeeks, [weekKey(crew.id, entry.week)]: { ...entry, settled } } }
}

/** The crew's week now: earlier weeks settled first, this one made, and settled once its result is due. */
function superWeekOf(start: MockSave, crewId: string, now: number) {
  let data = start
  const week = crewWeek(now, config)
  for (const entry of Object.values(data.superWeeks ?? {}).filter(item => item.crewId === crewId && item.week < week && !item.settled).sort((a, b) => a.week - b.week))
    data = settleWeek(data, entry)
  let entry = data.superWeeks?.[weekKey(crewId, week)]
  if (!entry) {
    entry = { crewId, week, mark: data.marks?.[crewId] ?? 1, go: null, settled: null, claimed: false }
    data = { ...data, superWeeks: { ...data.superWeeks, [weekKey(crewId, week)]: entry } }
  }
  if (!entry.settled && now >= superSchedule(week, config).settlesAt) {
    data = settleWeek(data, entry)
    entry = data.superWeeks![weekKey(crewId, week)]
  }
  return { data, entry, previous: data.superWeeks?.[weekKey(crewId, week - 1)] ?? null }
}

const putWeek = (data: MockSave, entry: MockSuperWeek): MockSave => ({ ...data, superWeeks: { ...data.superWeeks, [weekKey(entry.crewId, entry.week)]: entry } })

function view(data: MockSave, crew: MockCrew, entry: MockSuperWeek, now: number, withMembers: boolean): SuperWeekView {
  const sc = superComputer(entry.mark, entry.week, config)
  const schedule = superSchedule(entry.week, config)
  const members = withMembers
    ? membersOf(crew, data).map(member => ({
        id: member.id,
        clubName: member.clubName,
        lineupScore: member.lineupScore,
        self: member.id === SELF,
        ...superStanding(member.lineupScore, member.since, sc, config),
        arcadeShare: member.id === SELF ? (goCounts(entry.go) ? entry.go.score / entry.go.max : entry.go ? 0 : null) : 0.6,
      })).sort((a, b) => Number(b.in) - Number(a.in) || b.lineupScore - a.lineupScore)
    : []
  const mine = entry.settled?.lines.find(line => line.owner === SELF)
  const me = members.find(member => member.self)
  return {
    week: entry.week,
    mark: entry.mark,
    markName: markName(entry.mark),
    styleId: sc.style.id,
    styleLabel: sc.style.label,
    formation: sc.formation,
    rating: sc.rating,
    entry: sc.entry,
    target: sc.target,
    cabinet: sc.cabinet,
    kickoffAt: schedule.kickoffAt,
    settlesAt: schedule.settlesAt,
    joinedBy: schedule.joinedBy,
    settled: Boolean(entry.settled),
    members,
    lines: entry.settled?.lines ?? null,
    points: entry.settled?.points ?? null,
    beaten: entry.settled ? entry.settled.beaten : null,
    chest: superChest(entry.mark, config),
    myGo: entry.go,
    canGo: !entry.settled && now < schedule.kickoffAt && !entry.go && Boolean(me) && !me!.late,
    claim: entry.settled?.beaten && mine?.qualified ? (entry.claimed ? 'claimed' : 'ready') : 'none',
  }
}

function myCrewOrFail(data: MockSave) {
  if (!data.mine)
    throw fail('crew-none', 'Join a crew to take on the Super Computer.')
  return requireCrew(data, data.mine.crewId)
}

/** The Super Computer's view for the player's crew, saving whatever settling it did. */
async function superViewNow(): Promise<SuperView> {
  const now = mockNow()
  const start = answerRequests(load(), now)
  const crew = myCrewOrFail(start)
  const { data, entry, previous } = superWeekOf(start, crew.id, now)
  save(data)
  return { current: view(data, crew, entry, now, true), previous: previous?.settled ? view(data, crew, previous, now, false) : null }
}

export const superCalls: Pick<CrewApi, SuperCalls> = {
  superView: superViewNow,
  async startSuperGo() {
    const now = mockNow()
    const start = load()
    const crew = myCrewOrFail(start)
    const { data, entry } = superWeekOf(start, crew.id, now)
    save(data)
    const sc = superComputer(entry.mark, entry.week, config)
    let begun = false
    const response = await mockGameAction((ctx) => {
      const go = goStart(entry.go, ctx.state.ticket, superGoSeed(entry.week, sc.cabinet))
      if (go === 'played')
        throw fail('super-played', entry.go?.open ? 'You started your go and left it, so it counts 0 this week.' : 'You have had your go this week. Your score counts on Saturday.')
      if (go === 'resume')
        return { state: ctx.state }
      if (superStanding(0, data.mine!.since, sc, config).late)
        throw fail('super-late', 'You joined on Friday or later, so you play from next week.')
      begun = true
      return startSuperGo(ctx, sc)
    })
    if (begun)
      save(putWeek(load(), { ...entry, go: OPEN_GO }))
    return response
  },
  async finishSuperGo(taps) {
    const response = await mockGameAction(ctx => finishSuperGo(ctx, taps))
    const start = load()
    const crew = myCrewOrFail(start)
    const { data, entry } = superWeekOf(start, crew.id, mockNow())
    const recorded = entry.week === response.week && !entry.settled && Boolean(entry.go?.open) && response.startedAt < superSchedule(entry.week, config).kickoffAt
    save(recorded ? putWeek(data, { ...entry, go: response.go }) : data)
    return { ...response, counted: recorded && goCounts(response.go) }
  },
  async claimSuperChest(week) {
    const start = load()
    const crew = myCrewOrFail(start)
    const { data } = superWeekOf(start, crew.id, mockNow())
    const entry = data.superWeeks?.[weekKey(crew.id, week)]
    if (!entry?.settled?.beaten)
      throw fail('super-no-chest', 'There is no chest for that week.')
    if (!entry.settled.lines.find(line => line.owner === SELF)?.qualified)
      throw fail('super-no-chest', 'The chest is for the members who played. Reach the entry rating to share it next time.')
    if (entry.claimed)
      throw fail('super-claimed', 'You have taken this chest.')
    const response = await mockGameAction(ctx => claimSuperChest(ctx, entry.mark, entry.week, treasuryLevel(myTreasury(), config).chestBonus))
    save(putWeek(data, { ...entry, claimed: true }))
    return response
  },
}
