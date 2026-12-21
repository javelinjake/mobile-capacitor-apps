import { DEFAULT_CONFIG, HAIR_STYLES, leagueName, PACK_CHANGED, perfectTaps, playConfig } from '@ld/pixel-pitch-core'
import { beforeEach, describe, expect, it } from 'vitest'
import { gameApi } from '@/features/game/api/game.mock'
import { playerLayers } from '@/features/game/lib/player-layers'
import { refusalCode } from '@/features/game/lib/refused'
import { useAuthStore } from '@/stores/auth.store'

const HOUR = 60 * 60 * 1000
const newClub = { name: 'Harbour Town', crest: 5, kitPrimary: '#3f7fd6', kitSecondary: '#f4f4f4' }

describe('the mock game api', () => {
  beforeEach(() => {
    sessionStorage.clear()
    useAuthStore.setState({ userId: `user-${Math.random()}` })
  })

  it('has no club until onboarding, then a fielded squad and a level debut with its penalty to take', async () => {
    expect(await gameApi.sync()).toBeNull()
    const created = await gameApi.createClub(newClub)
    expect(created.cards).toHaveLength(5)
    expect(created.club.state.lineup.every(Boolean)).toBe(true)
    expect(created.fixtures[0]).toMatchObject({ no: -1, result: 'draw' })
    expect(created.club.state.idle.gems).toBe(DEFAULT_CONFIG.daily.gems)
    await expect(gameApi.createClub(newClub)).rejects.toThrow('already have a club')
  })

  it('plays the matches that fell due when the clock moves on, and lists them newest first', async () => {
    await gameApi.createClub(newClub)
    window.__pixelPitchClock!.advance(10 * HOUR)
    const synced = await gameApi.sync()
    // The quick opening's matches, then one every three hours.
    const played = DEFAULT_CONFIG.league.openingGapsMinutes.length + 3
    expect(synced!.fixtures.map(fixture => fixture.no)).toEqual(Array.from({ length: played }, (_, no) => no))
    expect((await gameApi.readFixtures(2)).map(fixture => fixture.no)).toEqual([played - 1, played - 2])
  })

  it('binds a pack decision to the pack it was made for, as the api does', async () => {
    await gameApi.createClub(newClub)
    window.__pixelPitchClock!.advance(10 * HOUR)
    const opened = await gameApi.openPack('shelf')
    const pack = opened.club.state.pendingPack!
    const decisions = pack.playerIds.map(() => 'sell' as const)
    const stale = await gameApi.decidePack({ packNo: pack.no - 1, playerIds: pack.playerIds, decisions }).catch((error: unknown) => error)
    // Read the way the reveal reads it, so the mock and the api refuse alike.
    expect(refusalCode(stale)).toBe(PACK_CHANGED)
    expect((await gameApi.sync())!.club.state.pendingPack).toEqual(pack)
    const decided = await gameApi.decidePack({ packNo: pack.no, playerIds: pack.playerIds, decisions })
    expect(decided.club.state.pendingPack).toBeNull()
  })

  it('plays a friendly now and lists it with the newest matches', async () => {
    await gameApi.createClub(newClub)
    window.__pixelPitchClock!.advance(60_000)
    const played = await gameApi.playFriendly()
    expect(played.fixture).toMatchObject({ no: -2, points: 0 })
    expect(played.fixtures.at(-1)).toEqual(played.fixture)
    expect((await gameApi.readFixtures(1))[0].no).toBe(-2)
  })

  it('folds a squad saved before copies stacked into one card per footballer, starters included', async () => {
    const created = await gameApi.createClub(newClub)
    const key = Object.keys(sessionStorage).find(name => name.startsWith('pp-mock-club:'))!
    const saved = JSON.parse(sessionStorage.getItem(key)!) as { cards: Array<Record<string, unknown>>, nextCardId: number }
    // The old rules: two more cards of the first starter, saved without a copy count, one of them playing too.
    const starter = created.cards[0]
    const extra = [0, 1].map(() => ({ id: String(saved.nextCardId++), playerId: starter.playerId, stars: 1, trained: 0 }))
    saved.cards = [...saved.cards.map(({ copies: _copies, ...card }) => card), ...extra]
    sessionStorage.setItem(key, JSON.stringify(saved))

    const synced = (await gameApi.sync())!
    const mine = synced.cards.filter(card => card.playerId === starter.playerId)
    expect(mine).toEqual([{ ...starter, copies: 2 }])
    expect(synced.cards.every(card => typeof card.copies === 'number')).toBe(true)
    expect(synced.club.state.lineup).toEqual(created.club.state.lineup)
    // Kept that way, and the copies merge into a star on the same card.
    const merged = await gameApi.upgrade(starter.id)
    expect(merged.cards.find(card => card.id === starter.id)).toMatchObject({ stars: 2, copies: 0 })
  })

  it('refuses what the server would refuse', async () => {
    const created = await gameApi.createClub(newClub)
    await expect(gameApi.setLineup('2-2', [created.cards[0].id, created.cards[0].id, null, null, null])).rejects.toThrow('only fill one slot')
    await expect(gameApi.sell(created.cards[0].id)).rejects.toThrow('out of the lineup')
  })
})

describe('sprites and labels', () => {
  it('layers a player body, kit, boots and hair, with gloves for a keeper', () => {
    const outfield = playerLayers({ skin: 0, hairStyle: HAIR_STYLES.indexOf('afro'), hairColour: 0 }, ['#ff0000', '#00ff00'])
    expect(outfield.map(layer => layer.path)).toEqual([
      'players/body/body_skin1.png',
      'players/kit/kit_plain_template.png',
      'players/kit/shorts_template.png',
      'players/kit/socks_template.png',
      'players/kit/boots.png',
      'players/hair/hair_afro_black.png',
    ])
    const keeper = playerLayers({ skin: 4, hairStyle: 0, hairColour: 0 }, ['#ff0000', '#00ff00'], 'GK')
    expect(keeper.at(-1)!.path).toBe('players/kit/gk_gloves.png')
    expect(keeper.some(layer => layer.path.includes('hair'))).toBe(false)
  })

  it('names the ladder Park League 3 up to the Grand League', () => {
    expect([1, 5, 6, 12].map(tier => leagueName(tier, DEFAULT_CONFIG))).toEqual(['Park League 3', 'Floodlit League 2', 'Floodlit League 1', 'Grand League'])
  })
})

describe('the written match report', () => {
  it('has a beat per setup and outcome, holds each long enough to read, and the whole match comes to about half a minute', async () => {
    const { beatsOf, totalMs } = await import('@/features/game/lib/beats')
    const { commentate, DEFAULT_CONFIG: config, FORMATIONS } = await import('@ld/pixel-pitch-core')
    const fixture = {
      no: 1,
      kickoffAt: 0,
      formation: '2-2' as const,
      squads: { ours: ['A One', 'B Two', 'C Three', 'D Four', 'E Five'], theirs: ['F One', 'G Two', 'H Three', 'I Four', 'J Five'] },
      rival: { index: 0, name: 'Rovers', formation: '1-2-1' as const, rating: 50, att: 50, def: 50 },
      events: [{ minute: 12, side: 'for' as const, kind: 'goal' as const, slot: 0 }, { minute: 30, side: 'against' as const, kind: 'save' as const, slot: 1 }],
      goalsFor: 1,
      goalsAgainst: 0,
      result: 'win' as const,
    }
    expect(FORMATIONS['2-2'].roles).toHaveLength(5)
    const moments = commentate({ clubName: 'Us', fixture, config, seed: 'x' })
    const beats = beatsOf(moments)
    // Two beats for a chance, one for everything else.
    expect(beats).toHaveLength(moments.reduce((sum, moment) => sum + (moment.outcome === null ? 1 : 2), 0))
    expect(beats.map(beat => beat.moment)).toEqual([...beats.map(beat => beat.moment)].sort((a, b) => a - b))
    for (const beat of beats) {
      expect(beat.ms).toBeGreaterThanOrEqual(1400)
      expect(beat.ms).toBeLessThanOrEqual(4600)
    }
    // A goal's outcome is held longer than a setup, so the finish can be read.
    const goal = moments.findIndex(moment => moment.kind === 'goal')
    const [setup, outcome] = beats.filter(beat => beat.moment === goal)
    expect(setup.part).toBe('setup')
    expect(outcome.ms).toBeGreaterThan(setup.ms)
    expect(totalMs(beats)).toBeGreaterThan(12_000)
    expect(totalMs(beats)).toBeLessThan(45_000)
  })
})

describe('local notifications', () => {
  it('plans a shelf alert, a results summary after the next three matches, a trays alert and the daily challenge, and drops the shelf one when it is full', async () => {
    const { buildNotificationPlans } = await import('@/features/game/lib/notification-plans')
    const { planNotifications } = await import('@ld/native/notification-plan')
    useAuthStore.setState({ userId: `user-${Math.random()}` })
    sessionStorage.clear()
    const created = await gameApi.createClub(newClub)
    const plans = buildNotificationPlans(created, DEFAULT_CONFIG)

    const byType = Object.fromEntries(plans.map(plan => [plan.type, plan]))
    // A new club starts with a full shelf (its starter packs), so there is no shelf alert yet. It has the streak,
    // and for a player who stays away, a nudge and then the return gift.
    expect(Object.keys(byType)).toEqual(expect.arrayContaining(['challenge', 'full-time', 'trays-full', 'streak', 'comeback']))
    expect(plans.filter(plan => plan.type === 'comeback').map(plan => plan.at)).toEqual([created.now + 2 * 24 * HOUR, created.now + 3 * 24 * HOUR])
    // Each says how much it matters, so a busy day keeps the streak and results over the shelf and the challenge.
    expect(byType.streak.priority).toBeGreaterThan(byType.challenge.priority!)
    expect(byType['full-time'].priority).toBeGreaterThan(byType.challenge.priority!)
    const { gapBefore } = await import('@ld/pixel-pitch-core')
    const { league } = created.club.state
    expect(byType['full-time'].at).toBe(league.nextKickoffAt + gapBefore(league.fixtureNo + 1, league, DEFAULT_CONFIG) + gapBefore(league.fixtureNo + 2, league, DEFAULT_CONFIG) + 60_000)
    // With the shelf emptied, it is full again three packs later, at 4 hours each.
    const emptied = { ...created, club: { ...created.club, state: { ...created.club.state, idle: { ...created.club.state.idle, shelfPacks: 0 } } } }
    const shelf = buildNotificationPlans(emptied, DEFAULT_CONFIG).find(plan => plan.type === 'shelf-full')!
    expect(shelf.at).toBe(created.club.state.idle.shelfClockAt + 3 * 4 * HOUR)
    expect(byType['trays-full'].at).toBe(created.club.state.idle.trayCollectedAt + 8 * HOUR)

    const full = { ...created, club: { ...created.club, state: { ...created.club.state, idle: { ...created.club.state.idle, shelfPacks: 10 } } } }
    expect(buildNotificationPlans(full, DEFAULT_CONFIG).some(plan => plan.type === 'shelf-full')).toBe(false)

    // The shared planner keeps alerts out of quiet hours and drops the types the player switched off.
    const allowed = planNotifications(plans, { enabledTypes: ['full-time'], now: created.now })
    expect(allowed.map(plan => plan.type)).toEqual(['full-time'])
    // Tapping any of them opens a screen.
    const { ALERT_SCREEN } = await import('@/features/game/lib/notification-plans')
    expect(plans.every(plan => ALERT_SCREEN[plan.type])).toBe(true)
  })
})

describe('the shop in the playtest build', () => {
  beforeEach(() => {
    sessionStorage.clear()
    useAuthStore.setState({ userId: `user-${Math.random()}` })
  })

  it('pays pretend purchases at once, as the webhook would, and spends gems on what the shop lists', async () => {
    const created = await gameApi.createClub(newClub)
    const gems = await gameApi.pretendPurchase!('pp_gems_500')
    expect(gems.club.state.idle.gems).toBe(created.club.state.idle.gems + 550)
    // An id the rules do not know pays nothing and fails, as it would in the live app.
    await expect(gameApi.pretendPurchase!('pp_nothing')).rejects.toThrow('not on sale')

    const pass = await gameApi.pretendPurchase!('pp_league_pass')
    expect(pass.club.state.idle.hasPass).toBe(true)

    const starter = await gameApi.pretendPurchase!('pp_starter')
    expect(starter.club.state.signings.pending).toBe(1)

    const kit = await gameApi.buyKit('claret')
    expect(kit.club.kitPrimary).toBe('#7a1f3d')
    expect(kit.club.state.kits).toEqual(['claret'])
    const crest = await gameApi.changeIdentity({ crest: 9 })
    expect(crest.club.crest).toBe(9)
    // The kit survives a sync: it is stored on the club, not only in the answer.
    expect((await gameApi.sync())!.club).toMatchObject({ crest: 9, kitPrimary: '#7a1f3d' })
  })
})

describe('the quest chain', () => {
  it('starts with opening a pack, which is claimed from the mock once it is done, and points the tabs at it', async () => {
    const { questNow, guidedTab } = await import('@/features/game/lib/quests')
    useAuthStore.setState({ userId: `user-${Math.random()}` })
    sessionStorage.clear()
    const created = await gameApi.createClub(newClub)
    const first = questNow(created, DEFAULT_CONFIG)!
    expect(first).toMatchObject({ index: 0, done: false, guided: true })
    expect(first.step.id).toBe('open-pack')
    expect(guidedTab(first)).toBe('/packs')
    await expect(gameApi.claimQuest('open-pack')).rejects.toThrow(/Finish this step/)
    const opened = await gameApi.openPack('shelf')
    expect(guidedTab(questNow(opened, DEFAULT_CONFIG))).toBe('/club')
    const claimed = await gameApi.claimQuest('open-pack')
    expect(claimed.club.state.quests.claimed).toEqual(['open-pack'])
    expect(claimed.rewards).toEqual(DEFAULT_CONFIG.quests.steps[0].rewards)
    expect(questNow(claimed, DEFAULT_CONFIG)!.step.id).toBe('sign')
  })
})

describe('the first match\'s penalty, offline', () => {
  it('waits at the debut, and scored turns the stored match into a win', async () => {
    useAuthStore.setState({ userId: `user-${Math.random()}` })
    sessionStorage.clear()
    const created = await gameApi.createClub(newClub)
    const debut = created.fixtures.find(fixture => fixture.no === -1)!
    expect(debut.result).toBe('draw')
    expect(created.club.state.live).toMatchObject({ fixtureNo: -1, kind: 'penalty' })
    const started = await gameApi.startChance(-1)
    const ticket = started.club.state.ticket!
    window.__pixelPitchClock!.advance(20_000)
    const scored = await gameApi.finishChance(perfectTaps(ticket.cabinet!, ticket.seed, playConfig(DEFAULT_CONFIG, ticket)) as never)
    expect(scored).toMatchObject({ scored: true, before: 'draw', after: 'win', points: 0 })
    expect(scored.changedFixtures?.find(fixture => fixture.no === -1)).toMatchObject({ result: 'win', goalsFor: debut.goalsFor + 1, points: 0 })
    expect(scored.club.state.league.points).toBe(created.club.state.league.points)
  })
})
