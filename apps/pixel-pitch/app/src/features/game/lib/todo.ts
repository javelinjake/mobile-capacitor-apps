import type { GameConfig, GameResponse, GauntletView, Player } from '@ld/pixel-pitch-core'
import type { CrewSuperWeek } from './crew-jobs'
import type { CupTies } from './cup-ties'
import type { Quest } from './quests'
import { academyReady, buildingOf, CALENDAR_DAYS, canUpgrade, challengeCabinet, challengePlayed, chanceOutcome, cupView, dayIndex, energyAt, gauntletOpen, gauntletTheme, gauntletWeek, nextCupDayStart, nextCupWeekStart, streakStatus, waitingToClaim } from '@ld/pixel-pitch-core'
import { CABINETS } from './cabinets'
import { CHANCE_NAME } from './chances'
import { kickoffWords } from './crew-words'
import { ALL_COMERS_PAGE } from './cup-watch'
import { GAUNTLET_PAGE, LADDER_NAME, ladderPage } from './gauntlet'
import { hubShows } from './hub-stage'
import { newParts } from './new-parts'
import { rewardWords } from './reward-words'

const HOUR = 60 * 60_000
const DAY = 24 * HOUR
/** The player's day and the cups' UK day can end an hour apart: both are "tonight", so neither jumps the other. */
const SAME_NIGHT = 2 * HOUR

/** A reward taken on the row itself. Everything else is a link to where it is done. */
export type TodoClaim = 'gift' | 'streak' | 'freePack' | 'quest'

export interface Todo {
  /** Stays the same while the job is waiting. */
  key: string
  title: string
  /** What it pays or asks, in a few words. */
  detail: string
  /** The word on its button. */
  button: string
  to?: string
  claim?: TodoClaim
  /** When it runs out, on the server's clock. What runs out first is listed first; without one it can wait. */
  until?: number
  /** Before everything else, whenever the rest runs out. */
  first?: boolean
  /** A part of the game not met yet: put away once it is opened. The id it is remembered by. */
  isNew?: string
}

export interface TodoInput {
  game: GameResponse
  config: GameConfig
  catalogue: readonly Player[]
  /** The server's clock. */
  now: number
  cups: CupTies | null
  crew: { superGo: CrewSuperWeek | null, clashGo: { cabinet: string, closesAt: number } | null, chest: boolean }
  /** The last match, when it has not been watched yet. */
  toWatch: { no: number, rival: string } | null
  /** The Gauntlet's week, from its cache: the list does without it until it has loaded, and once its week is over. */
  gauntlet: GauntletView | undefined
  /** The quest, when a finished one is claimed from the list and not on a card of its own. */
  quest: Quest | null
  /** A new account's welcome gift is waiting. */
  gift: boolean
  /** The streak has its own card on screen (a new club's first day). */
  streakCard?: boolean
  /** The new parts of the game already opened or put away; null while hints are off. */
  met: ReadonlySet<string> | null
}

const cabinetName = (cabinet: string) => CABINETS.find(entry => entry.cabinet === cabinet)?.name ?? 'Arcade'

function claims({ game, config, catalogue, now, quest, gift, streakCard }: TodoInput, tonight: number): Todo[] {
  const { state } = game.club
  const waiting = waitingToClaim({ state, catalogue, config, now })
  const list: Todo[] = []
  if (gift)
    list.push({ key: 'gift', title: 'Your welcome gift', detail: config.onboarding.accountBonus.map(rewardWords).join(', '), button: 'Open', claim: 'gift', first: true })
  if (quest?.done)
    list.push({ key: `quest:${quest.step.id}`, title: `Quest done: ${quest.step.label}`, detail: quest.step.rewards.map(rewardWords).join(', '), button: 'Claim', claim: 'quest', first: true })
  const streak = streakStatus(state.calendar, dayIndex(now, config), config)
  if (streak.next !== null && !streakCard) {
    list.push(streak.broken
      ? { key: 'streak', title: `${streak.streak}-day streak at risk`, detail: streak.saveable ? 'You missed a day: keep it or start again' : 'Too long away: it starts again', button: 'See', claim: 'streak', until: tonight }
      : { key: 'streak', title: 'Login streak', detail: `Day ${streak.next} of ${CALENDAR_DAYS} · ${rewardWords(config.calendar.rewards[streak.next - 1])}`, button: 'Claim', claim: 'streak', until: tonight })
  }
  if (waiting.freePack)
    list.push({ key: 'freePack', title: config.daily.freePackCount === 1 ? 'Free pack' : `${config.daily.freePackCount} free packs`, detail: 'One a day, on us', button: 'Open', claim: 'freePack', until: tonight })
  if (waiting.goals > 0)
    list.push({ key: 'goals', title: waiting.goals === 1 ? 'A goal is done' : `${waiting.goals} goals are done`, detail: 'Rewards to claim today', button: 'Claim', to: '/goals', until: tonight })
  return list
}

function games({ game, config, now, cups, crew }: TodoInput, tonight: number): Todo[] {
  const { state } = game.club
  const list: Todo[] = []
  const cupNight = nextCupDayStart(now, config)
  if (cups?.level?.ready) {
    const view = cupView(state, now, config)
    list.push({ key: 'cup', title: view.today?.shootout ? 'Cup shoot-out' : 'Cup tie', detail: view.cup && view.today ? `${view.cup.name}, ${view.today.round >= view.rounds ? 'the final' : `round ${view.today.round}`}` : 'Yours to play today', button: 'Play', to: '/league?tab=cups', until: cupNight })
  }
  if (cups?.allComers?.ready)
    list.push({ key: 'all-comers', title: 'All-Comers Cup', detail: cups.allComers.left > 1 ? `${cups.allComers.left} ties left today` : 'One tie left today', button: 'Play', to: ALL_COMERS_PAGE, until: cupNight })
  if (!challengePlayed(state, now, config) && hubShows(game, config)('challenge'))
    list.push({ key: 'challenge', title: 'Daily challenge', detail: `${cabinetName(challengeCabinet(now, config))} · one go today`, button: 'Play', to: '/challenge', until: tonight })
  if (crew.chest)
    list.push({ key: 'crew-chest', title: 'Crew chest', detail: 'Your crew earned it', button: 'Open', to: '/league?view=crew' })
  if (crew.superGo)
    list.push({ key: 'super', title: `Super Computer ${crew.superGo.markName}`, detail: `Your ${cabinetName(crew.superGo.cabinet)} go · by ${kickoffWords(crew.superGo.kickoffAt)}`, button: 'Play', to: '/crew/super/play', until: crew.superGo.kickoffAt })
  if (crew.clashGo)
    list.push({ key: 'clash', title: 'Crew Clash arcade day', detail: `Your ${cabinetName(crew.clashGo.cabinet)} go for the crew`, button: 'Play', to: '/crew/clash/play', until: crew.clashGo.closesAt })
  return list
}

function rest(input: TodoInput): Todo[] {
  const { game, config, catalogue, now, toWatch, gauntlet, met } = input
  const { state } = game.club
  const waiting = waitingToClaim({ state, catalogue, config, now })
  const list: Todo[] = []
  const { pending } = state.signings
  if (pending > 0)
    list.push({ key: 'signing', title: pending === 1 ? 'Star Signing' : `${pending} Star Signings`, detail: 'Pick one of three players', button: 'Choose', to: '/signing' })
  const first = state.chances[0]
  if (first) {
    const after = chanceOutcome(first, state, config)
    list.push({ key: 'chances', title: state.chances.length === 1 ? 'Big Chance' : `${state.chances.length} Big Chances`, detail: `${CHANCE_NAME[first.kind]} · turns ${first.goalsFor}–${first.goalsAgainst} into ${after.goalsFor}–${after.goalsAgainst}`, button: 'Play', to: '/chances' })
  }
  if (waiting.passTiers > 0)
    list.push({ key: 'pass', title: 'League Pass', detail: waiting.passTiers === 1 ? 'A reward to claim' : `${waiting.passTiers} rewards to claim`, button: 'Claim', to: '/pass' })
  if (waiting.albumSets > 0)
    list.push({ key: 'album', title: waiting.albumSets === 1 ? 'Album team finished' : `${waiting.albumSets} album teams finished`, detail: 'A reward for each', button: 'Claim', to: '/album' })
  if (toWatch)
    list.push({ key: `watch:${toWatch.no}`, title: toWatch.no >= 0 ? `Match ${toWatch.no + 1} is in` : 'A result is in', detail: `v ${toWatch.rival}`, button: 'Watch', to: `/match/${toWatch.no}` })

  const { build, training } = state.grounds
  if (build && build.readyAt <= now) {
    const name = build.kind === 'ground' ? buildingOf(build.id, config)?.name : config.stadium.stands.find(stand => stand.id === build.id)?.name
    list.push({ key: `build:${build.id}:${build.level}`, title: `${name ?? 'Building'} finished`, detail: `Level ${build.level} is up`, button: 'See', to: build.kind === 'ground' ? '/stadium?tab=grounds' : '/stadium' })
  }
  const trained = training.filter(session => session.readyAt <= now).length
  if (trained > 0)
    list.push({ key: 'training', title: trained === 1 ? 'Training session done' : `${trained} training sessions done`, detail: 'At the Training Ground', button: 'See', to: '/stadium?tab=grounds' })
  if (academyReady(state, config, now))
    list.push({ key: `academy:${state.grounds.academy.picks}`, title: 'Academy intake', detail: 'Sign one young player, free', button: 'Choose', to: '/academy' })

  const packs = state.idle.shelfPacks + state.starPacks + (state.pendingPack ? 1 : 0)
  if (packs > 0)
    list.push({ key: 'packs', title: packs === 1 ? '1 pack to open' : `${packs} packs to open`, detail: state.pendingPack ? 'One is half open' : 'On your shelf', button: 'Open', to: '/packs' })
  const merges = game.cards.filter(card => canUpgrade(card, config)).length
  if (merges > 0)
    list.push({ key: 'merge', title: merges === 1 ? 'A player can merge' : `${merges} players can merge`, detail: 'Spare copies make a new star', button: 'Merge', to: '/squad?view=merge' })
  const energy = energyAt(state, config, now)
  if (energy > 0 && hubShows(game, config)('arcade'))
    list.push({ key: 'arcade', title: energy === 1 ? '1 arcade play' : `${energy} arcade plays`, detail: 'Win tokens for player offers', button: 'Play', to: '/arcade' })

  if (gauntletOpen(state.league.tier, config)) {
    // The week is the server clock's: a cached copy from last week says nothing about this one.
    const week = gauntletWeek(now, config)
    const view = gauntlet?.week === week ? gauntlet : undefined
    const furthest = (view?.ladders ?? [])
      .flatMap(entry => (entry.run && entry.run.week === week ? [{ ladder: entry.ladder, rung: entry.run.rung }] : []))
      .sort((a, b) => b.rung - a.rung)[0]
    const until = nextCupWeekStart(now, config)
    list.push(furthest
      ? { key: 'gauntlet', title: 'The Gauntlet', detail: `Rung ${furthest.rung} on ${LADDER_NAME[furthest.ladder]}`, button: 'Climb', to: ladderPage(furthest.ladder), until }
      : { key: 'gauntlet', title: 'The Gauntlet', detail: `New week: ${(view?.theme ?? gauntletTheme(week, config)).name}`, button: 'Start', to: GAUNTLET_PAGE, until })
  }

  // One new part of the game at a time, after what is already going on.
  const part = met && newParts({ game, config, now }).find(entry => !met.has(entry.id))
  if (part)
    list.push({ key: `new:${part.id}`, title: part.title, detail: part.detail, button: 'See', to: part.to, isNew: part.id })
  return list
}

/**
 * Everything the player can do on the club screen now, in one list: rewards to claim, games to play and choices to
 * make. What runs out first is first, what can wait follows in a fixed order, so the same job is not in two places and
 * the most pressing one never needs a scroll. Countdowns are not here (they are in "Coming up"), nor are the stadium's
 * coins, which have the Collect button above it.
 */
export function todoList(input: TodoInput): Todo[] {
  const { config, now } = input
  const tonight = (dayIndex(now, config) + 1) * DAY + config.daily.dayStartOffsetMinutes * 60_000
  const list = [...claims(input, tonight), ...games(input, tonight), ...rest(input)]
  const rank = ({ first, until }: Todo) => {
    if (first)
      return -1
    if (until === undefined)
      return Number.POSITIVE_INFINITY
    return Math.abs(until - tonight) <= SAME_NIGHT ? tonight : until
  }
  // Compared, not subtracted: two that never run out are equal, and Infinity minus Infinity is not a number.
  return list.map((todo, at) => ({ todo, at, rank: rank(todo) })).sort((a, b) => (a.rank === b.rank ? a.at - b.at : a.rank < b.rank ? -1 : 1)).map(entry => entry.todo)
}
