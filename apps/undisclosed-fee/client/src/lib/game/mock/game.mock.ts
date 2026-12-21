import type { NotificationPrefs } from '@ld/api-client'
import type { CardMember, LeagueSummary, RevealCell, RevealResponse, TableRow } from '@ld/undisclosed-fee-core'
import type { GameApi } from '../game-api.types'
import type { MockLeague, MockWorld } from './mock-world'
import { ApiError } from '@ld/api-client'
import { answerList, answersOpen, compareNames, dayCloses, daysLeftInWeek, dayTotals, dayWinners, gameDay, gameDeadline, gameWeek, joinNames, jointBids, missKey, missView, nextIndex, NOTIFICATION_TYPES, openSigning, percentBeaten, rankDay, rankWeek, sayNames, scoreAnswer, storyCards, validShares, weekSoFar, winStreak } from '@ld/undisclosed-fee-core'
import { sleep } from '@ld/utils/async/sleep'
import { addDays, localMinutes, UK_CLOCK } from '@ld/utils/date/local-time'
import { slugify } from '@ld/utils/string/slugify'
import { hasBlockedWord } from '@ld/utils/string/word-filter'
import { edition } from '../../../config/client'
import { mockStorage } from '../../platform/mock-storage'
import { MATES } from './mock-mates'
import { pastAnswer, pastDays, pastNext, pastPlay, pastSummary, stillToPlay } from './mock-past'
import { crowdSpends, current, currentPlay, dayTotalsMap, leaguesToday, membersOf, missOf, myPlay, playOf, profileOf, served, viewOf, viewsOf } from './mock-play'
import { config, content, load, MockRuleError, now, people, questionIdsFor, questions, save, selfId } from './mock-world'

const PREFS_KEY = 'uf-mock-notifications'
function prefs(): NotificationPrefs {
  const saved = mockStorage().getItem(PREFS_KEY)
  return saved ? JSON.parse(saved) as NotificationPrefs : { types: [...NOTIFICATION_TYPES], disabledTypes: [], quietHours: { start: '22:00', end: '08:00' }, timeZone: 'Europe/London', maxPerDay: config.notifications.maxPerDay }
}

// The game api in the browser. Each call loads the save, runs the same core rules the server runs, saves and answers,
// with a short pause like a network call. Refusals come back as ApiErrors shaped like the server's.

async function respond<T>(run: (world: MockWorld) => T): Promise<T> {
  await sleep(40)
  const world = load()
  try {
    const result = run(world)
    save(world)
    return structuredClone(result)
  }
  catch (error) {
    if (error instanceof MockRuleError)
      throw new ApiError(error.status, error.message, { errors: [{ message: error.message, data: { code: error.code } }] })
    throw error
  }
}

const refuse = (code: string, message: string, status = 400) => new MockRuleError(message, status, code)

function league(world: MockWorld, id: string): MockLeague {
  const found = world.leagues.find(l => l.id === id)
  if (!found)
    throw refuse('league-missing', 'That league is not one of yours.', 404)
  return found
}

function summaries(world: MockWorld): LeagueSummary[] {
  const day = gameDay(now())
  return [...world.leagues].sort((a, b) => compareNames(a.name, b.name)).map((l) => {
    const table = rankDay(membersOf(l, world), dayTotalsMap(l, day, world))
    return { id: l.id, name: l.name, members: l.members.length, played: table.filter(e => e.rank !== null).length, myRank: table.find(e => e.userId === selfId())?.rank ?? null, isAdmin: l.members.some(m => m.userId === selfId() && m.role === 'admin'), inviteCode: l.inviteCode }
  })
}

function requireName(world: MockWorld) {
  if (!world.name)
    throw refuse('name-needed', 'Pick a display name first, so your mates know it is you.')
}

function cleanLeagueName(value: string): string {
  const name = value.replace(/\s+/g, ' ').trim()
  if (name.length < 2 || name.length > config.league.nameMaxLength)
    throw refuse('bad-name', `A league name is 2 to ${config.league.nameMaxLength} characters.`)
  if (hasBlockedWord(name))
    throw refuse('bad-name', 'Pick a different league name.')
  return name
}

function newLeague(world: MockWorld, name: string, withMates: number): MockLeague {
  const id = `league-${world.nextId++}`
  const code = `${slugify(name).slice(0, 24) || 'league'}-${String(world.nextId * 7919).slice(-6).padStart(6, 'K')}`
  const created: MockLeague = { id, name, inviteCode: code, members: [{ userId: selfId(), role: withMates ? 'member' : 'admin', since: now() }] }
  for (const mate of MATES.slice(0, withMates))
    created.members.unshift({ userId: mate.id, role: created.members.length === 1 ? 'admin' : 'member', since: now() - 86_400_000 })
  world.leagues.push(created)
  return created
}

/** Adds computer mates to every league that has fewer than four members. A playtest tool. */
export function addMates() {
  const world = load()
  for (const l of world.leagues) {
    for (const mate of MATES) {
      if (l.members.length >= 4)
        break
      if (!l.members.some(m => m.userId === mate.id))
        l.members.push({ userId: mate.id, role: 'member', since: now() })
    }
  }
  save(world)
}

/** The mates play today's five at once. A playtest tool. */
export function matesPlayNow() {
  const world = load()
  world.matesNow = [...new Set([...world.matesNow, gameDay(now())])]
  save(world)
}

function reveal(world: MockWorld, l: MockLeague, day: string): RevealResponse {
  const self = selfId()
  const members = membersOf(l, world)
  const totals = dayTotalsMap(l, day, world)
  const mine = totals.get(self)
  const closed = answersOpen(day, config, now(), false)
  const body: RevealResponse = {
    now: now(),
    day,
    league: { id: l.id, name: l.name, members: members.length },
    unlocked: Boolean(mine?.finished) || closed,
    complete: closed || members.every(m => totals.get(m.userId)?.finished),
    members: members.map(m => ({ userId: m.userId, name: m.name, isMe: m.userId === self, finished: Boolean(totals.get(m.userId)?.finished), totalSpend: null })),
    questions: [],
    cards: [],
    reactions: config.reactions,
  }
  if (!body.unlocked)
    return body
  const ids = questionIdsFor(day)
  const finished = members.filter(m => totals.get(m.userId)?.finished)
  // Mates' games carry no question ids in the mock: everyone gets the same five.
  const playsOf = new Map(finished.map(m => [m.userId, { ...playOf(m.userId, day, world)!, questionIds: ids }]))
  // How each answer is said beside the others to the same question: "Smith" and "Smith" are said in full.
  const said = new Map(Array.from({ length: config.questionsPerDay }, (_, index) => [index, sayNames(people, finished.map(m => playsOf.get(m.userId)!.signings.find(s => s.index === index)?.personId), edition().roles)]))
  const sayOf = (index: number, personId: string | null) => (personId ? said.get(index)?.get(personId) : undefined)
  for (let index = 0; index < config.questionsPerDay; index++) {
    const cells: Record<string, RevealCell | null> = Object.fromEntries(members.map(m => [m.userId, null]))
    const joint = jointBids(finished.map((m) => {
      const s = playsOf.get(m.userId)!.signings.find(x => x.index === index)!
      return { userId: m.userId, name: m.name, personId: s.personId, panic: s.panic }
    }))
    for (const m of finished) {
      const signing = playsOf.get(m.userId)!.signings.find(s => s.index === index)!
      const signingId = `${m.userId}|${day}|${index}`
      const emoji = world.reactions[`${l.id}:${signingId}`]
      cells[m.userId] = { personId: signing.personId, name: sayOf(index, signing.personId) ?? 'No answer', fee: signing.fee ?? config.panicFee, band: signing.band ?? 'panic', panic: signing.panic, miss: joint.has(m.userId) ? missView('joint-bid', missKey(day, m.userId, index), config, { mates: joinNames(joint.get(m.userId)!) }) : missOf(m.userId, signing, playsOf.get(m.userId)!), reactions: emoji ? [{ emoji, count: 1, mine: true }] : [], signingId }
    }
    body.questions.push({ index, prompt: questions.get(ids[index]!)?.prompt ?? '', cells })
  }
  body.members = body.members.map(m => ({ ...m, totalSpend: totals.get(m.userId)?.finished ? totals.get(m.userId)!.totalSpend : null }))
  const cardMembers: CardMember[] = finished.map(m => ({
    userId: m.userId,
    name: m.name,
    totalSpend: totals.get(m.userId)!.totalSpend,
    signings: playsOf.get(m.userId)!.signings.map((s) => {
      const person = s.personId ? people.get(s.personId) : undefined
      return { index: s.index, personId: s.personId, personShort: sayOf(s.index, s.personId) ?? null, personName: person?.name ?? null, fee: s.fee ?? config.panicFee, band: s.band ?? 'panic', panic: s.panic, miss: missOf(m.userId, s, playsOf.get(m.userId)!) }
    }),
  }))
  const history = Array.from({ length: 14 }, (_, i) => addDays(day, body.complete ? -i : -i - 1))
  const winners = history.map(key => dayWinners(rankDay(members, dayTotalsMap(l, key, world))))
  const week = weekSoFar(day)
  const results = new Map(members.map(m => [m.userId, new Map(week.flatMap(d => (playOf(m.userId, d, world) ? [[d, dayTotals(playOf(m.userId, d, world)!, config)] as const] : [])))]))
  const weekLeader = week.length > 1
    ? { before: rankWeek({ members, days: week.slice(0, -1), todayKey: day, results, config })[0]?.userId ?? null, after: rankWeek({ members, days: week, todayKey: day, results, config })[0]?.userId ?? null, daysLeft: daysLeftInWeek(day) }
    : undefined
  body.cards = storyCards({ finished: cardMembers, questionsPerDay: config.questionsPerDay, streaks: new Map(members.map(m => [m.userId, winStreak(m.userId, winners)])), weekLeader, config })
  return body
}

export const mockGameApi: GameApi = {
  today: () => respond((world) => {
    const play = currentPlay(world)
    const day = play?.dayKey ?? gameDay(now())
    const totals = play ? dayTotals(play, config) : null
    return {
      now: now(),
      day,
      closesAt: dayCloses(day),
      status: !play ? 'not-started' : totals!.finished ? 'finished' : 'in-progress',
      questionsPerDay: config.questionsPerDay,
      current: current(play),
      signings: viewsOf(play),
      totalSpend: totals?.totalSpend ?? 0,
      ...leaguesToday(world),
      profile: profileOf(world),
    }
  }),
  next: () => respond((world) => {
    let play = currentPlay(world)
    if (!play) {
      const day = gameDay(now())
      play = { dayKey: day, startedAt: now(), signings: [], questionIds: questionIdsFor(day) }
      world.plays[day] = play
      const minute = localMinutes(now(), UK_CLOCK)
      world.usualPlayMinute = world.usualPlayMinute === null ? minute : Math.round(world.usualPlayMinute * 0.7 + minute * 0.3)
    }
    const open = openSigning(play)
    if (open)
      return { now: now(), day: play.dayKey, question: served(play, open) }
    const index = nextIndex(play, config)
    if (index === null)
      throw refuse('day-finished', 'You have played today\'s five. Come back after midnight.')
    if (now() > gameDeadline(play.dayKey, config))
      throw refuse('day-closed', 'The window has shut on that game.')
    const signing = { index, servedAt: now(), answeredAt: null, personId: null, band: null, fee: null, share: null, panic: null }
    world.plays[play.dayKey] = { ...play, signings: [...play.signings, signing] }
    return { now: now(), day: play.dayKey, question: served(world.plays[play.dayKey]!, signing) }
  }),
  answer: request => respond((world) => {
    const play = myPlay(world, request.day)
    if (!play)
      throw refuse('not-started', 'That game has not started.')
    const signing = play.signings.find(s => s.index === request.index)
    if (!signing)
      throw refuse('not-served', 'That question has not been asked yet.')
    if (request.skipped !== undefined && (request.skipped !== true || request.personId !== null))
      throw refuse('bad-answer', 'A skip signs nobody: send personId null with skipped true.')
    if (request.personId !== null && !people.has(request.personId))
      throw refuse('unknown-person', 'Pick a name from the suggestions.')
    let next = play
    if (signing.answeredAt === null) {
      const question = questions.get(play.questionIds[request.index]!)!
      const scored = scoreAnswer({ signing, personId: request.personId, skipped: request.skipped === true, answeredAt: now(), validShares: validShares(question), config })
      next = { ...play, signings: play.signings.map(s => (s.index === request.index ? scored : s)) }
      world.plays[request.day] = next
    }
    const totals = dayTotals(next, config)
    const final = next.signings.find(s => s.index === request.index)!
    return { now: now(), signing: viewOf(final, next), totalSpend: totals.totalSpend, finished: totals.finished }
  }),
  summary: day => respond((world) => {
    const play = day ? myPlay(world, day) : currentPlay(world)
    if (!play)
      throw refuse('not-started', 'You have not played that day.', 404)
    const totals = dayTotals(play, config)
    return { now: now(), day: play.dayKey, finished: totals.finished, signings: viewsOf(play), totalSpend: totals.totalSpend, panicBuys: totals.panicBuys, percentBeaten: totals.finished ? percentBeaten(totals.totalSpend, crowdSpends(play.dayKey, world)) : null }
  }),
  answers: (day, index) => respond((world) => {
    const mine = myPlay(world, day)
    // With no real game that day, a past play of it opens its answers the same way, once all five are done.
    const past = mine ? undefined : pastPlay(world, day)
    if ((past && !dayTotals(past, config).finished) || !answersOpen(day, config, now(), Boolean(mine && dayTotals(mine, config).finished)))
      throw refuse('locked', 'Play the day first.', 403)
    const questionId = (mine ?? past)?.questionIds[index]
    if (!questionId)
      throw refuse('bad-request', 'There is no such question.')
    // The seed's questions come round again: a past day's answers wait until today's five are played.
    if (past && stillToPlay(world, questionId))
      throw refuse('locked', 'Play today\'s five first.', 403)
    const question = questions.get(questionId)!
    // Who signed what counts the players who played the day for real. A past play adds nothing to it.
    const plays = [mine, ...MATES.map(mate => playOf(mate.id, day, world))]
    const picks = new Map<string, number>()
    for (const play of plays) {
      const pick = play?.signings[index]
      if (pick?.personId && !pick.panic)
        picks.set(pick.personId, (picks.get(pick.personId) ?? 0) + 1)
    }
    const own = (mine ?? past)?.signings.find(signing => signing.index === index)
    const myPick = own && !own.panic ? own.personId : null
    const answers = answerList(question.answers, config, id => people.get(id)?.name ?? id)
      .map(answer => ({ ...answer, mine: answer.personId === myPick, pickedToday: picks.get(answer.personId) ?? 0 }))
    return { now: now(), day, index, prompt: question.prompt, answers }
  }),
  pastDays: () => respond(pastDays),
  pastNext: day => respond(world => pastNext(world, day)),
  pastAnswer: request => respond(world => pastAnswer(world, request)),
  pastSummary: day => respond(world => pastSummary(world, day)),
  report: input => respond((world) => {
    world.reports.push(input)
  }),
  people: version => respond(() => {
    const current = `seed:${content().people.length}`
    return { version: current, people: version === current ? null : content().people }
  }),
  profile: () => respond(world => profileOf(world)),
  updateProfile: name => respond((world) => {
    const clean = name.replace(/\s+/g, ' ').trim()
    if (clean.length < 2 || clean.length > config.league.displayNameMaxLength)
      throw refuse('bad-name', `Pick a name of 2 to ${config.league.displayNameMaxLength} characters.`)
    if (hasBlockedWord(clean))
      throw refuse('bad-name', 'Pick a different name.')
    world.name = clean
    return profileOf(world)
  }),
  leagues: () => respond(world => ({ now: now(), leagues: summaries(world) })),
  createLeague: name => respond((world) => {
    requireName(world)
    const created = newLeague(world, cleanLeagueName(name), 0)
    return { now: now(), leagues: summaries(world), leagueId: created.id }
  }),
  previewLeague: code => respond((world) => {
    const known = world.leagues.find(l => l.inviteCode.toLowerCase() === code.toLowerCase())
    // Offline there is nobody else: any other code opens a league of computer mates.
    return known
      ? { id: known.id, name: known.name, members: known.members.length, full: false, alreadyIn: true }
      : { id: 'preview', name: code.replace(/-[a-z0-9]{4,6}$/i, '').replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'The Lads', members: 3, full: false, alreadyIn: false }
  }),
  joinLeague: code => respond((world) => {
    requireName(world)
    const known = world.leagues.find(l => l.inviteCode.toLowerCase() === code.toLowerCase())
    const joined = known ?? newLeague(world, code.replace(/-[a-z0-9]{4,6}$/i, '').replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'The Lads', 3)
    return { now: now(), leagues: summaries(world), leagueId: joined.id }
  }),
  leaveLeague: leagueId => respond((world) => {
    league(world, leagueId)
    world.leagues = world.leagues.filter(l => l.id !== leagueId)
    return { now: now(), leagues: summaries(world) }
  }),
  renameLeague: (leagueId, name) => respond((world) => {
    league(world, leagueId).name = cleanLeagueName(name)
    return { now: now(), leagues: summaries(world) }
  }),
  removeMember: (leagueId, userId) => respond((world) => {
    const l = league(world, leagueId)
    l.members = l.members.filter(m => m.userId !== userId || m.userId === selfId())
    return { now: now(), leagues: summaries(world) }
  }),
  table: (leagueId, view) => respond((world) => {
    const l = league(world, leagueId)
    const day = gameDay(now())
    const members = membersOf(l, world)
    const today = dayTotalsMap(l, day, world)
    const self = selfId()
    const canNudge = (id: string) => id !== self && !today.get(id)?.finished && !world.nudges.includes(`${day}:${id}`)
    const days = weekSoFar(day)
    const rows: TableRow[] = view === 'today'
      ? rankDay(members, today).map(e => ({ userId: e.userId, name: e.name, isMe: e.userId === self, rank: e.rank, spend: e.spend, panicBuys: e.panicBuys, played: e.rank !== null, canNudge: canNudge(e.userId) }))
      : rankWeek({ members, days, todayKey: day, results: new Map(members.map(m => [m.userId, new Map(days.flatMap(d => (playOf(m.userId, d, world) ? [[d, dayTotals(playOf(m.userId, d, world)!, config)] as const] : [])))])), config })
          .map(e => ({ userId: e.userId, name: e.name, isMe: e.userId === self, rank: e.rank, spend: e.spend, panicBuys: e.panicBuys, played: e.todayCounted, daysMissed: e.daysMissed, canNudge: canNudge(e.userId) }))
    return {
      now: now(),
      closesAt: dayCloses(day),
      league: summaries(world).find(s => s.id === l.id)!,
      view,
      day,
      week: gameWeek(day),
      rows,
      members: l.members.map(m => ({ userId: m.userId, name: members.find(x => x.userId === m.userId)!.name, isMe: m.userId === self, isAdmin: m.role === 'admin' })),
    }
  }),
  reveal: (leagueId, day) => respond((world) => {
    const l = league(world, leagueId)
    return reveal(world, l, day ?? currentPlay(world)?.dayKey ?? gameDay(now()))
  }),
  react: (leagueId, signingId, emoji) => respond((world) => {
    league(world, leagueId)
    const key = `${leagueId}:${signingId}`
    if (emoji === null || world.reactions[key] === emoji)
      delete world.reactions[key]
    else
      world.reactions[key] = emoji
  }),
  nudge: (leagueId, userId) => respond((world) => {
    league(world, leagueId)
    const key = `${gameDay(now())}:${userId}`
    if (world.nudges.includes(key))
      throw refuse('already-nudged', 'You have nudged them today.')
    // Computer mates keep the default quiet hours; otherwise they "get" it.
    const minute = localMinutes(now(), UK_CLOCK)
    if (minute >= 22 * 60 || minute < 8 * 60)
      return { nudged: false, outcome: 'quiet' as const }
    world.nudges.push(key)
    return { nudged: true, outcome: 'delivered' as const }
  }),
  notificationPrefs: async () => prefs(),
  updateNotificationPrefs: async (patch) => {
    const next = { ...prefs(), ...patch }
    mockStorage().setItem(PREFS_KEY, JSON.stringify(next))
    return next
  },
}
