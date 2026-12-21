import type { AllComersView, ChallengeBoard, FavouriteResponse, FixtureResult, GameResponse, GauntletFinish, GauntletMatch, GauntletRun, GauntletView, Player, ReportPage, Reward, SavedReport } from '@ld/pixel-pitch-core'
import type { GameApi } from './game-api.types'
import { isApiError } from '@ld/api-client'
import { DEFAULT_CONFIG, parseConfig } from '@ld/pixel-pitch-core'
import { getApi } from '@/lib/api/client'
import { readAction, sendOnce } from './send-once'

interface PlayerDoc {
  id: number
  catalogueId: string
  name: string
  nation: number
  position: Player['position']
  altPosition?: Player['position'] | null
  rarity: Player['rarity']
  rating: number
  sprite: Player['sprite']
}

type FixtureDoc = FixtureResult & { id: number }

/** A write: one key per intent until answered, so a tap again after a lost answer is applied once (`sendOnce`). */
function act<T = object>(path: string, body: Record<string, unknown> = {}) {
  return sendOnce<GameResponse & T>(path, body)
}

export const gameApi: GameApi = {
  async sync() {
    try {
      return await readAction<GameResponse>('/game/sync')
    }
    catch (error) {
      if (isApiError(error) && error.status === 404)
        return null
      throw error
    }
  },
  createClub: input => act('/game/club', { ...input }),
  pickGoal: id => act('/game/goal-choice', { id }),
  setLineup: (formation, lineup, saveAs) => act('/game/lineup', { formation, lineup, saveAs }),
  sell: cardId => act('/game/sell', { cardId }),
  lockCard: (cardId, locked) => act('/game/lock', { cardId, locked }),
  sellMany: cardIds => act('/game/sell-many', { cardIds }),
  upgrade: (cardId, stars) => act('/game/upgrade', { cardId, stars }),
  train: (cardId, pay = 'coins', trained) => act('/game/train', { cardId, pay, trained }),
  openPack: source => act('/game/packs/open', { source }),
  buyPack: shown => act('/game/packs/buy', { shown }),
  arcadePack: (position, shown) => act('/game/packs/arcade', { position, shown }),
  buyProPack: shown => act('/game/packs/pro', { shown }),
  playCupTie: () => act('/cup/play-tie'),
  readAllComers: () => readAction<AllComersView>('/cup/all-comers', {}),
  enterAllComers: () => act('/cup/all-comers/enter'),
  setAllComersLineup: (formation, lineup) => act('/cup/all-comers/lineup', { formation, lineup }),
  playAllComers: round => act('/cup/all-comers/play', { round }),
  claimAllComers: week => act('/cup/all-comers/claim', { week }),
  readGauntlet: () => readAction<GauntletView>('/game/gauntlet', {}),
  readReports: (filter, page) => readAction<ReportPage>('/game/reports', { filter, page }),
  readReport: id => readAction<SavedReport>('/game/reports/one', { id }),
  setShirt: (playerId, shirt) => act('/game/shirt', { playerId, shirt }),
  setFavourite: (id, favourite) => sendOnce<FavouriteResponse>('/game/reports/favourite', { id, favourite }),
  kickOffGauntlet: (ladder, formation, lineup, key) => getApi().action<GameResponse & { run: GauntletRun, match: GauntletMatch, settled: GauntletFinish | null, rewards: Reward[] }>('/game/gauntlet/kickoff', { ladder, formation, lineup }, key),
  finishGauntlet: (finish, key) => getApi().action<GameResponse & GauntletFinish>('/game/gauntlet/finish', { ...finish }, key),
  startShootout: () => act('/cup/shootout/start'),
  finishShootout: taps => act('/cup/shootout/finish', { ...taps }),
  skipShootout: () => act('/cup/shootout/skip'),
  buyLook: lookId => act('/game/look/buy', { lookId }),
  wearLook: (kind, lookId) => act('/game/look/wear', { kind, lookId }),
  buyTransfer: playerId => act('/game/transfer/buy', { playerId }),
  buyRequest: input => act('/game/transfer/request', input),
  startProject: input => act('/game/projects/start', input),
  equipProject: input => act('/game/projects/equip', input),
  decidePack: choice => act('/game/packs/decide', { packNo: choice.packNo, playerIds: [...choice.playerIds], decisions: [...choice.decisions] }),
  markNewsSeen: at => act('/game/news/seen', { at }),
  kickOffNow: quote => act('/game/league/kickoff', { ...quote }),
  playFriendly: () => act('/game/friendly'),
  collectStadium: () => act('/game/stadium/collect'),
  collectIdle: () => act('/game/idle/collect', {}),
  upgradeStadium: (stand, level) => act('/game/stadium/upgrade', stand ? { stand, level } : {}),
  collectTray: () => act('/game/arcade/collect', {}),
  claimAll: () => act('/game/claim-all', {}),
  startPlay: (cabinet, paid) => act('/game/arcade/start', { cabinet, paid }),
  finishPlay: (cabinet, taps) => act('/game/arcade/finish', { cabinet, taps }),
  skipPlay: cabinet => act('/game/arcade/skip', { cabinet }),
  startWarmup: () => act('/game/warmup/start'),
  finishWarmup: taps => act('/game/warmup/finish', { taps }),
  startChance: fixtureNo => act('/game/chance/start', { fixtureNo }),
  finishChance: taps => act('/game/chance/finish', { taps }),
  skipChance: fixtureNo => act('/game/chance/skip', { fixtureNo }),
  startChallenge: () => act('/game/challenge/start'),
  finishChallenge: taps => act('/game/challenge/finish', { taps }),
  readBoard: () => readAction<ChallengeBoard>('/game/challenge/board', {}),
  claimWeekly: () => act('/game/challenge/weekly'),
  claimGoal: goalId => act('/game/goals/claim', { goalId }),
  buildGround: (id, level) => act('/game/grounds/build', { id, level }),
  startTraining: cardId => act('/game/grounds/training/start', { cardId }),
  collectTraining: () => act('/game/grounds/training/collect', {}),
  pickAcademy: playerId => act('/game/grounds/academy/pick', { playerId }),
  claimQuest: stepId => act('/game/quests/claim', { stepId }),
  claimFreePack: () => act('/game/goals/free-pack'),
  claimAccountBonus: () => act('/game/account-bonus/claim'),
  claimCalendar: () => act('/game/calendar/claim'),
  saveStreak: via => act('/game/calendar/save', { via }),
  startAd: reward => act('/game/ad/start', { reward }),
  takeAdReward: reward => act('/game/ad/reward', { reward }),
  claimPassTier: (track, tier) => act('/game/pass/claim', { track, tier }),
  claimAlbumSet: setId => act('/game/album/claim', { setId }),
  refillEnergy: () => act('/game/shop/energy'),
  buyBenchSlots: () => act('/game/shop/bench'),
  retryWarmup: () => act('/game/shop/warmup'),
  buyKit: kitId => act('/game/shop/kit', { kitId }),
  changeIdentity: change => act('/game/identity', { ...change }),
  chooseSigning: playerId => act('/game/signing', { playerId }),
  async readCatalogue() {
    const result = await getApi().collection<PlayerDoc>('players').find({ limit: 1000, depth: 0 })
    return result.docs.map(doc => ({
      id: doc.catalogueId,
      name: doc.name,
      nation: doc.nation,
      position: doc.position,
      ...(doc.altPosition ? { altPosition: doc.altPosition } : {}),
      rarity: doc.rarity,
      rating: doc.rating,
      sprite: doc.sprite,
    }))
  },
  async readConfig() {
    const global = await getApi().request<{ config?: unknown }>('/api/globals/game-config')
    return global.config ? parseConfig(global.config) : DEFAULT_CONFIG
  },
  async readFixtures(limit) {
    const result = await getApi().collection<FixtureDoc>('fixtures').find({ sort: '-kickoffAt', limit, depth: 0 })
    return result.docs
  },
}
