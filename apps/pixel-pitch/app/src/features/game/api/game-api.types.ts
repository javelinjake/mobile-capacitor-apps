import type { AdReward, AllComersOpponent, AllComersRun, AllComersTie, AllComersView, AnyTaps, Cabinet, CabinetTaps, ChallengeBoard, ChallengeResult, ChanceResult, ClaimAllResult, CupTie, FavouriteResponse, FixtureResult, FormationId, GameConfig, GameResponse, GauntletFinish, GauntletLadderId, GauntletMatch, GauntletRun, GauntletView, HistoryFilter, IdentityChange, KickoffQuote, LookKind, MatchOutcome, NewClub, PackDecision, PassTrack, Player, PlayerRequest, PlayResult, Position, QuestStep, ReportPage, Reward, SavedReport, ShirtId, ShootoutResult, ShootoutTaps, SkipResult, Ticket, TiePlayed, WarmupResult, WeeklyClaim } from '@ld/pixel-pitch-core'

/** Everything the game screens ask the server for. `game.live.ts` calls the api; `game.mock.ts` runs the rules here. */
/** A Gauntlet finish: the match it is for, the week and ladder it was kicked off on, and the moment's play. */
export interface GauntletFinishRequest {
  ladder: GauntletLadderId
  matchId: string
  week: number
  taps: AnyTaps | null
}

export interface GameApi {
  /** Catches the club up to now. `null` when the player has not created a club yet. */
  sync: () => Promise<GameResponse | null>
  createClub: (input: NewClub) => Promise<GameResponse>
  pickGoal: (id: string) => Promise<GameResponse>
  setLineup: (formation: FormationId, lineup: Array<string | null>, saveAs?: string) => Promise<GameResponse>
  sell: (cardId: string) => Promise<GameResponse>
  /** Locks a card so it is never sold, or unlocks it. */
  lockCard: (cardId: string, locked: boolean) => Promise<GameResponse>
  /** Sells several bench cards at once, all or none. */
  sellMany: (cardIds: string[]) => Promise<GameResponse>
  /** Merges a card's spare copies into its next star; the card keeps its id. */
  /** `seenStars`: the card's stars as shown, so a merge sent again is refused rather than made twice. */
  upgrade: (cardId: string, seenStars?: number) => Promise<GameResponse>
  /** +1 rating, paid in coins or (if the player picks) arcade tokens. */
  /** `seenTrained`: the card's training as shown, so a session sent again is refused rather than paid twice. */
  train: (cardId: string, pay?: 'coins' | 'tokens', seenTrained?: number) => Promise<GameResponse>
  /** Opens a pack from the shelf or a Star pack. The players wait to be signed or sold. */
  openPack: (source: 'shelf' | 'star') => Promise<GameResponse>
  /** Today's extra pack for coins: `shown` is its players as the screen showed them (`packOffer`), which the server checks. */
  buyPack: (shown: string[]) => Promise<GameResponse>
  /** Today's Position pack for a position, for tokens, with the players shown. */
  arcadePack: (position: Position, shown: string[]) => Promise<GameResponse>
  /** A look bought with coins (`cosmetics.coinLooks`), worn at once. */
  buyLook: (lookId: string) => Promise<GameResponse>
  /** Wears an owned look, or takes off the one of that kind (null). */
  wearLook: (kind: LookKind, lookId: string | null) => Promise<GameResponse>
  /** Today's Pro pack for coins (one a day), with the players shown: one of them Pro or better. */
  buyProPack: (shown: string[]) => Promise<GameResponse>
  /** A named player from today's transfer list. */
  buyTransfer: (playerId: string) => Promise<GameResponse & { player: Player, price: number }>
  /** Starts a club project for an honour, at the price the player was shown. */
  startProject: (input: { projectId: string, honour: string, cost: number }) => Promise<GameResponse>
  /** Puts a built edition of a project on show, or takes it off (null). */
  equipProject: (input: { projectId: string, doneId: string | null }) => Promise<GameResponse>
  /** The footballer chosen from a Player Request, with the day and price the player was shown. */
  buyRequest: (input: { request: PlayerRequest, playerId: string, day: number, price: number }) => Promise<GameResponse & { player: Player, price: number }>
  /** The choices, with the pack they were made for (its number and players as shown), from the same reveal. */
  decidePack: (choice: PackDecision) => Promise<GameResponse>
  /** The player has seen the club news added at `at` (`state.news.at`); news added since stays. */
  markNewsSeen: (at: number) => Promise<GameResponse>
  /** Plays the next league match now: free in the opening run, then for gems. The answer's `fixtures` holds it. */
  /** Names the match (`fixtureNo` before it is played) and the gem price the player was shown. */
  kickOffNow: (quote: KickoffQuote) => Promise<GameResponse & { fixture: FixtureResult, gems: number }>
  /** Plays a friendly now. The answer's `fixtures` holds it, last. */
  playFriendly: () => Promise<GameResponse & { fixture: FixtureResult }>
  collectStadium: () => Promise<GameResponse & { coins: number }>
  /** Takes the stadium's coins and the arcade tray's tokens together. */
  collectIdle: () => Promise<GameResponse & { coins: number, tokens: number }>
  /** Builds a stand a level (`north`, `south`, `east`, `west`), or the cheapest next level when none is named. */
  /** `seenLevel`: the level the stand would reach as shown, so an instant level sent again is not built twice. */
  upgradeStadium: (stand?: string, seenLevel?: number) => Promise<GameResponse & { stand: string, level: number, cost: number, readyAt: number }>
  /** Empties the arcade's one token tray. */
  collectTray: () => Promise<GameResponse & { tokens: number }>
  /** Starts a play: the ticket (with the game's seed) is in the answer's club state. `paid` spends gems for an extra play. */
  startPlay: (cabinet: Cabinet, paid: boolean) => Promise<GameResponse>
  /** Sends what the game recorded (its shape depends on the cabinet); the server replays it and answers with the score and pay. */
  finishPlay: <C extends Cabinet>(cabinet: C, taps: CabinetTaps[C]) => Promise<GameResponse & PlayResult>
  /** Skips a play of a game already scored in this league: one energy, paid as the best score there. */
  skipPlay: (cabinet: Cabinet) => Promise<GameResponse & SkipResult>
  /** Starts the warm-up for the next match: the ticket names the arcade game to play (`ticket.cabinet`). Free. */
  startWarmup: () => Promise<GameResponse>
  /** Sends the warm-up game's taps (that cabinet's shape); the server replays them and sets the match's attack bonus. */
  finishWarmup: (taps: AnyTaps) => Promise<GameResponse & WarmupResult>
  /** Starts a Big Chance or the live moment for a league match: the ticket (one round of its arcade game) is in the state. */
  startChance: (fixtureNo: number) => Promise<GameResponse>
  /** Sends the moment's taps; the server replays them. A scored moment comes back in `changedFixtures`. */
  finishChance: (taps: AnyTaps) => Promise<GameResponse & ChanceResult>
  /** Lets a moment go ("Let it play", or no tap in time): a miss. */
  skipChance: (fixtureNo: number) => Promise<GameResponse>
  /** Starts today's challenge: one attempt, so it counts as played from now. The ticket names the game. */
  startChallenge: () => Promise<GameResponse>
  /** Sends the challenge play's taps; the server replays them, pays and puts the score on the board. */
  finishChallenge: (taps: AnyTaps) => Promise<GameResponse & ChallengeResult>
  /** Today's board, this week's, and where the player stands. */
  readBoard: () => Promise<ChallengeBoard>
  /** Takes last week's reward. */
  claimWeekly: () => Promise<GameResponse & WeeklyClaim>
  /** Takes everything that is waiting (stadium, tray, calendar, free pack, goals, Pass, album) in one call. */
  claimAll: () => Promise<GameResponse & ClaimAllResult>
  claimGoal: (goalId: string) => Promise<GameResponse & { reward: Reward }>
  /** Builds a building of the grounds up a level: at once, or in the build slot until it is ready. */
  /** `seenLevel`: the level the building would reach as shown, so an instant level sent again is not built twice. */
  buildGround: (id: string, seenLevel?: number) => Promise<GameResponse & { id: string, level: number, cost: number, readyAt: number }>
  /** Puts a player in a training-ground session, paid now. */
  startTraining: (cardId: string) => Promise<GameResponse & { cardId: string, cost: number, readyAt: number }>
  /** Collects every ended session: each player +1 trained. */
  collectTraining: () => Promise<GameResponse & { collected: Array<{ cardId: string, trained: number }> }>
  /** Signs one player from the youth academy's intake, free. */
  pickAcademy: (playerId: string) => Promise<GameResponse & { player: Player, nextAt: number }>
  /** Claims the quest chain's current step, once it is done. */
  claimQuest: (stepId: string) => Promise<GameResponse & { step: QuestStep, rewards: Reward[] }>
  claimFreePack: () => Promise<GameResponse & { packs: number }>
  /** The welcome gift for saving the club to an account, once. Refused for a guest. */
  claimAccountBonus: () => Promise<GameResponse & { rewards: Reward[] }>
  claimCalendar: () => Promise<GameResponse & { day: number, reward: Reward }>
  /** Keeps a login streak broken by a missed day: free with the League Pass, else for gems. */
  saveStreak: (via: 'pass' | 'gems') => Promise<GameResponse & { streak: number }>
  claimPassTier: (track: PassTrack, tier: number) => Promise<GameResponse & { reward: Reward }>
  claimAlbumSet: (setId: string) => Promise<GameResponse & { reward: Reward }>
  /** What gems buy. Gems never buy a random pack. */
  refillEnergy: () => Promise<GameResponse>
  buyBenchSlots: () => Promise<GameResponse & { bench: number }>
  retryWarmup: () => Promise<GameResponse>
  buyKit: (kitId: string) => Promise<GameResponse>
  changeIdentity: (change: IdentityChange) => Promise<GameResponse>
  /** Uses a Star Signing on one of the three offered players. */
  chooseSigning: (playerId: string) => Promise<GameResponse & { player: Player }>
  /**
   * Mock data only: pays a store product at once, as the RevenueCat webhook would after a real purchase. The live
   * api has no such call: money only ever arrives through the store.
   */
  pretendPurchase?: (productId: string) => Promise<GameResponse>
  /** Asks for a rewarded ad: the reward must be on offer. Answers with what the ad must carry for the server to pay. */
  startAd: (reward: AdReward) => Promise<GameResponse & { userId: string, note: string }>
  /**
   * Takes an ad reward with no ad. The api pays it only for a League Pass holder (or a local api trusting the phone);
   * everyone else is paid by the ad network's callback. The mock pays it at once, as a pretend ad.
   */
  takeAdReward: (reward: AdReward) => Promise<GameResponse & { reward: AdReward, coins: number }>
  /** Plays today's level-cup tie. A level game waits for the shoot-out (`tie` null). */
  playCupTie: () => Promise<GameResponse & TiePlayed>
  /** Starts the shoot-out of today's level tie, or the same one again straight after a crash. */
  startShootout: () => Promise<GameResponse & { ticket: Ticket }>
  finishShootout: (taps: ShootoutTaps) => Promise<GameResponse & ShootoutResult>
  /** Leaves the shoot-out to the two sides' ratings. */
  skipShootout: () => Promise<GameResponse & { tie: CupTie, rewards: Reward[] }>
  /** The All-Comers Cup: this week's rule, the club's run, last week's unclaimed run and the board. */
  readAllComers: () => Promise<AllComersView>
  /** Enters this week's All-Comers Cup for the fee, with a line-up auto picked inside the rule. */
  enterAllComers: () => Promise<GameResponse>
  setAllComersLineup: (formation: FormationId, lineup: Array<string | null>) => Promise<GameResponse>
  /** Plays the next All-Comers tie. */
  /** `seenRound`: the tie as shown, so a tie sent again after a lost answer does not play the next one. */
  playAllComers: (seenRound?: number) => Promise<GameResponse & { run: AllComersRun, tie: AllComersTie, outcome: MatchOutcome, opponent: AllComersOpponent }>
  claimAllComers: (week: number) => Promise<GameResponse & { rewards: Reward[] }>
  /** The Gauntlet: this week's theme and reset, and each ladder's run and tables. */
  readGauntlet: () => Promise<GauntletView>
  /**
   * Kicks off the next match on a ladder with this line-up (inside the ladder's rule). A match left in play whose time
   * is up is settled first (`settled`); `rewards` holds what that and a new week's head start paid.
   */
  /** `key` is the kick-off's Idempotency-Key: the same key again is answered with the first kick-off's match. */
  kickOffGauntlet: (ladder: GauntletLadderId, formation: FormationId, lineup: Array<string | null>, key: string) => Promise<GameResponse & { run: GauntletRun, match: GauntletMatch, settled: GauntletFinish | null, rewards: Reward[] }>
  /**
   * Finishes one match once its time has passed: `taps` is the moment's play, or null when it was not taken. It names
   * the match (`matchId`) and the week it kicked off in, and is refused once that match is no longer in play. `key` is
   * the match's one Idempotency-Key: a retry with it gets the first answer again.
   */
  finishGauntlet: (finish: GauntletFinishRequest, key: string) => Promise<GameResponse & GauntletFinish>
  readCatalogue: () => Promise<Player[]>
  readConfig: () => Promise<GameConfig>
  /** The club's most recent matches, newest first. */
  readFixtures: (limit: number) => Promise<FixtureResult[]>
  /** A page of the club's saved matches, newest first. */
  readReports: (filter: HistoryFilter, page: number) => Promise<ReportPage>
  /** One saved match, as it stands. Refused with 404 once it is no longer kept. */
  readReport: (id: string) => Promise<SavedReport>
  /** Puts an earned special shirt on a footballer, or takes it off (null). */
  setShirt: (playerId: string, shirt: ShirtId | null) => Promise<GameResponse>
  /** Pins a saved match for good, or unpins it. Refused with 409 when the favourites are full, 404 once it is gone. */
  setFavourite: (id: string, favourite: boolean) => Promise<FavouriteResponse>
}
