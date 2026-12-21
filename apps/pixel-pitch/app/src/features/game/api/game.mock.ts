import type { GameApi } from './game-api.types'
import { adOffers, applyAdReward, applyPurchase, arcadePack, buildGround, buyBenchSlots, buyKit, buyLook, buyPack, buyProPack, buyRequest, buyTransfer, changeIdentity, chooseShirt, chooseSigning, claimAccountBonus, claimAlbumSet, claimAll, claimCalendar, claimFreePack, claimGoal, claimPassTier, claimQuest, claimWeekly, collectIdle, collectStadium, collectTraining, collectTray, dayIndex, decidePack, equipProject, finishChallenge, finishChance, finishPlay, finishShootout, finishWarmup, foundClub, GameRuleError, kickOffNow, markNewsSeen, NEW_CARD_PREFIX, openPack, passedTrace, pickAcademy, pickGoal, playCupTie, playFriendly, refillEnergy, retryWarmup, saveStreak, sellCard, sellCards, setCardLock, setLineup, settledReports, skipChance, skipPlay, skipShootout, startChallenge, startChance, startPlay, startProject, startShootout, startTraining, startWarmup, trainInClub, upgradeInClub, upgradeStadium, wearLook, weekOf } from '@ld/pixel-pitch-core'
import { mockStorage } from '@/lib/platform/mock-storage'
import { useAuthStore } from '@/stores/auth.store'
import { allComersMock } from './all-comers.mock'
import { mockBoard, mockWeekStanding } from './challenge.mock'
import { gauntletMock } from './gauntlet.mock'
import { mockReport, mockReportPage, setMockFavourite, storeMockReports } from './mock-reports'
import { catalogue, challengeEntries, challengeKey, config, identityOf, load, MockRuleError, now, players, respond, save, wrap } from './mock-store'
import './mock-playtest'

// The game rules running in the browser instead of on the server: development, Playwright and Lighthouse use it.
// It mirrors the api's actions using the same rules from @ld/pixel-pitch-core, on the club kept by mock-store.ts.
// Playwright moves the clock with window.__pixelPitchClock.

export { MOCK_PREFIX, mockClubForCrews, mockClubSnapshot, mockCrewKey, mockGameAction, mockNow } from './mock-store'

/** `?mock-club=1` (with `?mock-user=`) opens the game screens with a club already founded, for Lighthouse. */
function seedRequested() {
  return typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('mock-club') === '1'
}

export const gameApi: GameApi = {
  async sync() {
    if (!load()) {
      if (!seedRequested())
        return null
      await gameApi.createClub({ name: 'Harbour Town', crest: 0, kitPrimary: '#3f7fd6', kitSecondary: '#f4f4f4' })
    }
    return respond(mock => ({ state: mock.club.state }))
  },
  async createClub(input) {
    if (load())
      throw new MockRuleError('You already have a club.', 409)
    const at = now()
    const id = Math.floor(Math.random() * 1_000_000)
    const founded = foundClub({ clubId: id, now: at, config, catalogue, players })
    // Real ids for the starter cards, as the database gives them.
    const cards = founded.cards.map((card, index) => ({ ...card, id: String(index + 1) }))
    const lineup = founded.state.lineup.map(cardId => (cardId ? String(Number(cardId.slice(NEW_CARD_PREFIX.length)) + 1) : null))
    const state = { ...founded.state, lineup }
    const kept = storeMockReports({ reports: settledReports({ look: input, groups: [{ fixtures: [founded.debut], state, cards }], players, config }), changed: [], config, state })
    const club = { id, ...input, state: kept.state, version: 1 }
    save({ club, cards, fixtures: [founded.debut], nextCardId: cards.length + 1 })
    return { club, cards, fixtures: [founded.debut], events: founded.events, now: at, configVersion: config.version }
  },
  pickGoal: id => respond((mock, at) => wrap(() => ({ state: { ...mock.club.state, highlights: pickGoal(mock.club.state.highlights, id, at, config) } }))),
  setLineup: (formation, lineup, saveAs) => respond(mock => wrap(() => ({ state: setLineup(mock.club.state, formation, lineup, mock.cards, saveAs) }))),
  sell: cardId => respond(mock => wrap(() => sellCard(mock.club.state, mock.cards, cardId, players, config))),
  setShirt: (playerId, shirt) => respond((_mock, _at, ctx) => {
    if (!config.matchday.switches.careers)
      throw new MockRuleError('Special shirts are not open yet.', 409)
    return wrap(() => chooseShirt(ctx, playerId, shirt))
  }),
  lockCard: (cardId, locked) => respond(mock => wrap(() => ({ state: setCardLock(mock.club.state, mock.cards, cardId, locked) }))),
  sellMany: cardIds => respond(mock => wrap(() => sellCards(mock.club.state, mock.cards, cardIds, players, config))),
  upgrade: (cardId, stars) => respond(mock => wrap(() => upgradeInClub(mock.club.state, mock.cards, cardId, config, stars))),
  train: (cardId, pay = 'coins', trained) => respond(mock => wrap(() => trainInClub(mock.club.state, mock.cards, cardId, players, config, pay, trained))),
  openPack: source => respond((_mock, _at, ctx) => wrap(() => openPack(ctx, source))),
  buyPack: shown => respond((_mock, _at, ctx) => wrap(() => buyPack(ctx, shown))),
  arcadePack: (position, shown) => respond((_mock, _at, ctx) => wrap(() => arcadePack(ctx, position, shown))),
  buyProPack: shown => respond((_mock, _at, ctx) => wrap(() => buyProPack(ctx, shown))),
  ...allComersMock,
  ...gauntletMock,
  playCupTie: () => respond((_mock, _at, ctx) => wrap(() => playCupTie(ctx))),
  startShootout: () => respond((_mock, _at, ctx) => wrap(() => startShootout(ctx))),
  finishShootout: taps => respond((_mock, _at, ctx) => wrap(() => finishShootout(ctx, taps))),
  skipShootout: () => respond((_mock, _at, ctx) => wrap(() => skipShootout(ctx))),
  buyLook: lookId => respond((_mock, _at, ctx) => wrap(() => buyLook(ctx, lookId))),
  wearLook: (kind, lookId) => respond((_mock, _at, ctx) => wrap(() => wearLook(ctx, kind, lookId))),
  buyTransfer: playerId => respond((_mock, _at, ctx) => wrap(() => buyTransfer(ctx, playerId))),
  buyRequest: input => respond((_mock, _at, ctx) => wrap(() => buyRequest(ctx, input))),
  startProject: input => respond((_mock, _at, ctx) => wrap(() => startProject(ctx, input))),
  equipProject: input => respond((_mock, _at, ctx) => wrap(() => equipProject(ctx, input))),
  decidePack: choice => respond((_mock, _at, ctx) => wrap(() => decidePack(ctx, choice))),
  markNewsSeen: at => respond(mock => ({ state: markNewsSeen(mock.club.state, at) })),
  kickOffNow: quote => respond((_mock, _at, ctx) => {
    const result = wrap(() => kickOffNow(ctx, quote))
    return { ...result, fixtures: [result.extra!.fixture] }
  }),
  playFriendly: () => respond((_mock, _at, ctx) => {
    const result = wrap(() => playFriendly(ctx))
    return { ...result, fixtures: [result.extra!.fixture] }
  }),
  collectStadium: () => respond((_mock, _at, ctx) => wrap(() => collectStadium(ctx))),
  collectIdle: () => respond((_mock, _at, ctx) => wrap(() => collectIdle(ctx))),
  upgradeStadium: (stand, level) => respond((_mock, _at, ctx) => wrap(() => upgradeStadium(ctx, stand, level))),
  collectTray: () => respond((_mock, _at, ctx) => wrap(() => collectTray(ctx))),
  claimAll: () => respond((_mock, _at, ctx) => wrap(() => claimAll(ctx))),
  startPlay: (cabinet, paid) => respond((_mock, _at, ctx) => wrap(() => startPlay(ctx, cabinet, paid))),
  finishPlay: (cabinet, taps) => respond((_mock, _at, ctx) => wrap(() => finishPlay(ctx, cabinet, taps))),
  skipPlay: cabinet => respond((_mock, _at, ctx) => wrap(() => skipPlay(ctx, cabinet))),
  startWarmup: () => respond((_mock, _at, ctx) => wrap(() => startWarmup(ctx))),
  finishWarmup: taps => respond((_mock, _at, ctx) => wrap(() => finishWarmup(ctx, taps))),
  startChance: fixtureNo => respond((_mock, _at, ctx) => wrap(() => startChance(ctx, fixtureNo))),
  finishChance: taps => respond((_mock, _at, ctx) => {
    const chance = ctx.state.ticket?.chance
    const result = wrap(() => finishChance(ctx, taps))
    const liveTraces = chance && result.extra ? [{ fixtureNo: chance.fixtureNo, trace: result.extra.trace }] : []
    return { ...result, fixtureChanges: result.extra?.change ? [result.extra.change] : [], liveTraces }
  }),
  skipChance: fixtureNo => respond((_mock, _at, ctx) => {
    const chance = ctx.state.live?.fixtureNo === fixtureNo ? ctx.state.live : ctx.state.chances.find(entry => entry.fixtureNo === fixtureNo)
    const result = wrap(() => skipChance(ctx, fixtureNo))
    return { ...result, liveTraces: chance ? [{ fixtureNo, trace: passedTrace(chance, 'let-go') }] : [] }
  }),
  startChallenge: () => respond((_mock, _at, ctx) => wrap(() => startChallenge(ctx))),
  async finishChallenge(taps) {
    const response = await respond((_mock, _at, ctx) => wrap(() => finishChallenge(ctx, taps)))
    mockStorage().setItem(challengeKey(), JSON.stringify([...challengeEntries().filter(entry => entry.day !== response.day), { day: response.day, score: response.score }]))
    return response
  },
  async readBoard() {
    const game = await gameApi.sync()
    if (!game)
      throw new MockRuleError('Create your club first.', 404)
    return mockBoard(game, challengeEntries(), config, now())
  },
  claimWeekly: () => respond((_mock, at, ctx) => {
    const week = weekOf(dayIndex(at, config)) - 1
    return wrap(() => claimWeekly(ctx, week, mockWeekStanding(challengeEntries(), week, config)))
  }),
  claimGoal: goalId => respond((_mock, _at, ctx) => wrap(() => claimGoal(ctx, goalId))),
  buildGround: (id, level) => respond((_mock, _at, ctx) => wrap(() => buildGround(ctx, id, level))),
  startTraining: cardId => respond((_mock, _at, ctx) => wrap(() => startTraining(ctx, cardId))),
  collectTraining: () => respond((_mock, _at, ctx) => wrap(() => collectTraining(ctx))),
  pickAcademy: playerId => respond((_mock, _at, ctx) => wrap(() => pickAcademy(ctx, playerId))),
  claimQuest: stepId => respond((_mock, _at, ctx) => wrap(() => claimQuest(ctx, stepId))),
  claimFreePack: () => respond((_mock, _at, ctx) => wrap(() => claimFreePack(ctx))),
  claimAccountBonus: () => respond((_mock, _at, ctx) => wrap(() => {
    if (useAuthStore.getState().user?.isAnonymous)
      throw new GameRuleError('account-bonus-guest', 'Save your club to an account first: the gift comes with it.')
    return claimAccountBonus(ctx)
  })),
  claimCalendar: () => respond((_mock, _at, ctx) => wrap(() => claimCalendar(ctx))),
  saveStreak: via => respond((_mock, _at, ctx) => wrap(() => saveStreak(ctx, via))),
  // The playtest build has no ad network: a pretend ad (shown by the app) is paid at once, as a pretend purchase is.
  startAd: reward => respond((_mock, _at, ctx) => wrap(() => {
    const offer = adOffers(ctx.state, config, ctx.now)[reward]
    if (!offer.open)
      throw new GameRuleError(`ad-${offer.why}`, 'That is not on offer right now.')
    return { state: ctx.state, extra: { userId: 'mock', note: reward } }
  })),
  takeAdReward: reward => respond((_mock, _at, ctx) => wrap(() => applyAdReward(ctx, reward))),
  claimPassTier: (track, tier) => respond((_mock, _at, ctx) => wrap(() => claimPassTier(ctx, track, tier))),
  claimAlbumSet: setId => respond((_mock, _at, ctx) => wrap(() => claimAlbumSet(ctx, setId))),
  refillEnergy: () => respond((_mock, _at, ctx) => wrap(() => refillEnergy(ctx))),
  buyBenchSlots: () => respond((_mock, _at, ctx) => wrap(() => buyBenchSlots(ctx))),
  retryWarmup: () => respond((_mock, _at, ctx) => wrap(() => retryWarmup(ctx))),
  buyKit: kitId => respond((mock, _at, ctx) => wrap(() => {
    const result = buyKit(ctx, kitId, identityOf(mock))
    return { ...result, identity: result.extra!.identity }
  })),
  changeIdentity: change => respond((mock, _at, ctx) => wrap(() => {
    const result = changeIdentity(ctx, change, identityOf(mock))
    return { ...result, identity: result.extra!.identity }
  })),
  chooseSigning: playerId => respond((_mock, _at, ctx) => wrap(() => chooseSigning(ctx, playerId))),
  // The live api never pays a product the rules do not know, and the live app cannot buy one the store does not sell,
  // so the playtest refuses it too instead of saying thank you for nothing.
  pretendPurchase: productId => respond((_mock, _at, ctx) => {
    const result = wrap(() => applyPurchase(ctx, productId))
    if (!result)
      throw new MockRuleError('That is not on sale in the store right now. Try again later.', 404)
    return result
  }),
  readCatalogue: async () => catalogue,
  readConfig: async () => config,
  async readFixtures(limit) {
    return [...(load()?.fixtures ?? [])].sort((a, b) => b.kickoffAt - a.kickoffAt || b.no - a.no).slice(0, limit)
  },
  readReports: async (filter, page) => mockReportPage(filter, page, config),
  async setFavourite(id, favourite) {
    if (!config.matchday.switches.history)
      throw new MockRuleError('Favourites are not open yet.', 409, 'history-off')
    const result = setMockFavourite(id, favourite, config)
    if (result === null)
      throw new MockRuleError('That match is no longer kept.', 404, 'report-gone')
    if (result === 'full')
      throw new MockRuleError(`You can keep ${config.matchday.history.favourites} favourites. Unpin one first.`, 409, 'favourites-full')
    return result
  },
  async readReport(id) {
    const saved = mockReport(id)
    if (!saved)
      throw new MockRuleError('That match is no longer kept.', 404, 'report-gone')
    return saved
  },
}
