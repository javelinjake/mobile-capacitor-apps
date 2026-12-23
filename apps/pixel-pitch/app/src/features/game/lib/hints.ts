import type { ClubState, GameConfig, GameResponse, GroundId } from '@ld/pixel-pitch-core'
import type { Followed } from './followed-hint'
import type { Quest } from './quests'
import { allComersOpen, canUpgrade, crewsUnlocked, cupView, groundLevel, nextGroundLevel, openBuildings, stadiumPile } from '@ld/pixel-pitch-core'
import { questNow } from './quests'

/**
 * A hint: the one thing to tap next, highlighted with a pressing finger until it is done. Where it is (`path`, and the
 * sub-tab when the screen has them), the element to press (the first of `targets` on screen, by its `data-hint`), and
 * a line for the Next strip when the player is somewhere else.
 */
export interface Hint {
  id: string
  path: string
  /** The screen's sub-tab the target is under (`?tab=`), when it has them. */
  tab?: string
  targets: readonly string[]
  label: string
  /** Done once the target is tapped (a look, not a deed the club records). */
  tapDone?: boolean
  /** A first-session step: inside a modal with none of its targets, the finger follows the modal's own next step. */
  steps?: boolean
}

interface HintInput {
  game: GameResponse
  config: GameConfig
  now: number
  /** Hints tapped once, or skipped on the Next strip: kept on the device, and not shown again. */
  tapped: ReadonlySet<string>
  /** The quest step or daily goal the player set off to do from its Go button, if any. */
  followed?: Followed | null
}

/** Where each guided quest step is done, and what to press there. The order is the quest chain's. */
const QUEST_TARGETS: Record<string, Pick<Hint, 'path' | 'tab' | 'targets'>> = {
  'open-pack': { path: '/packs', targets: ['reveal-next', 'sign-confirm', 'open-pending', 'open-pack'] },
  'sign': { path: '/packs', targets: ['sign-confirm', 'reveal-next', 'open-pending', 'open-pack'] },
  'first-match': { path: '/club', targets: ['kickoff-go', 'kickoff'] },
  'arcade': { path: '/arcade', targets: ['cabinet-play'] },
  'calendar': { path: '/club', targets: ['calendar-claim'] },
  'first-stand': { path: '/stadium', tab: 'stadium', targets: ['build-stand'] },
}

/**
 * Where a quest step or daily goal of each kind is done, and what to press there, for one the player has set off to do
 * (`Followed`). Kinds with no one button to press (play matches, win promotion) have none.
 */
const FOLLOW_TARGETS: Record<string, Pick<Hint, 'path' | 'tab' | 'targets'>> = {
  trainPlayers: { path: '/squad', targets: ['train-confirm', 'train-player', 'squad-players'] },
  merges: { path: '/squad', targets: ['merge-confirm', 'merge-player', 'squad-players'] },
  packsOpened: { path: '/packs', targets: ['reveal-next', 'sign-confirm', 'open-pending', 'open-pack'] },
  openPacks: { path: '/packs', targets: ['reveal-next', 'sign-confirm', 'open-pending', 'open-pack'] },
  squad: { path: '/packs', targets: ['sign-confirm', 'reveal-next', 'open-pending', 'open-pack'] },
  signPlayers: { path: '/packs', targets: ['sign-confirm', 'reveal-next', 'open-pending', 'open-pack'] },
  playCabinets: { path: '/arcade', targets: ['cabinet-play'] },
  earnMedals: { path: '/arcade', targets: ['cabinet-play'] },
  standLevels: { path: '/stadium', tab: 'stadium', targets: ['build-stand'] },
  cupTies: { path: '/league', tab: 'cups', targets: ['cup-play'] },
  calendar: { path: '/club', targets: ['calendar-claim'] },
}

/** Whether a followed quest step or goal is still to do: the same step, not yet done; today's goal, not yet met. */
function stillToDo(followed: Followed, game: GameResponse, config: GameConfig) {
  if (followed.from === 'quest') {
    const quest = questNow(game, config)
    return quest !== null && quest.step.id === followed.id && !quest.done
  }
  const { daily } = game.club.state
  const goal = daily.goals.find(entry => entry.id === followed.id)
  return daily.day === followed.day && goal !== undefined && goal.progress < goal.target
}

/** The hint for a quest step or goal the player set off to do, while it is still to do. */
export function followedHint(followed: Followed | null | undefined, game: GameResponse, config: GameConfig): Hint | null {
  const where = followed ? FOLLOW_TARGETS[followed.kind] : undefined
  if (!followed || !where || !stillToDo(followed, game, config))
    return null
  return { id: `follow-${followed.from}-${followed.id}`, ...where, label: followed.label }
}

/** Whether the coins in hand and the stadium's pile pay for a building's next level, with the build slot free. */
function canBuild(state: ClubState, config: GameConfig, now: number, id: GroundId) {
  const building = openBuildings(config).find(entry => entry.id === id)
  if (!building || state.league.tier < building.unlockTier || state.grounds.build)
    return false
  const next = nextGroundLevel(state, building.id, config)
  return next !== null && next.cost <= state.coins + stadiumPile(state, config, now)
}

/** A first level of a building, once its plot is open and the club can pay: the hint stays until it is built. */
function firstBuild(id: GroundId, name: string, state: ClubState, config: GameConfig, now: number): Hint | null {
  if (groundLevel(state, id) > 0 || !canBuild(state, config, now, id))
    return null
  return { id: `build-${id}`, path: '/stadium', tab: 'grounds', targets: [`build-${id}`], label: `Build the ${name}` }
}

/** The guided first steps are claimed, or were skipped. */
function firstStepsDone(game: GameResponse, config: GameConfig) {
  const { quests } = game.club.state
  return quests.skipped || quests.claimed.length >= config.quests.guidedSteps
}

/**
 * The parts of the game a player meets after the first steps, each once, when it is their time: a merge ready, a Big
 * Chance banked, a cup tie today, the grounds, the transfer list, and what opens up the leagues (crews, the All-Comers
 * Cup, more buildings). Never before the stage they belong to.
 */
function featureHints({ game, config, now, tapped }: HintInput): Hint | null {
  const { state } = game.club
  if (!firstStepsDone(game, config))
    return null
  const candidates: Array<Hint | null> = [
    game.cards.some(card => canUpgrade(card, config)) ? { id: 'merge', path: '/packs', targets: ['merge-link'], label: 'A player is ready to merge into a new star', tapDone: true } : null,
    state.chances.length > 0 ? { id: 'big-chance', path: '/club', targets: ['chances-link'], label: 'A Big Chance is waiting: play it to change a result', tapDone: true } : null,
    cupView(state, now, config).today ? { id: 'cup-tie', path: '/league', tab: 'cups', targets: ['cup-play'], label: 'Today\'s cup tie is ready', tapDone: true } : null,
    firstBuild('physio', 'Physio Room', state, config, now),
    { id: 'transfers', path: '/packs', targets: ['transfers-link'], label: 'Buy the player you want on the transfer list', tapDone: true },
    firstBuild('training', 'Training Ground', state, config, now),
    crewsUnlocked(state.league.tier, config) ? { id: 'crews', path: '/league', targets: ['crew-switch'], label: 'Crews are open: team up with friends', tapDone: true } : null,
    allComersOpen(state.league.tier, config) ? { id: 'all-comers', path: '/league', tab: 'cups', targets: ['all-comers'], label: 'The All-Comers Cup is open', tapDone: true } : null,
    firstBuild('office', 'Manager\'s Office', state, config, now),
    firstBuild('academy', 'Youth Academy', state, config, now),
  ]
  return candidates.find(hint => hint !== null && !tapped.has(hint.id)) ?? null
}

/** The quest chain's hint: a reward to claim (on any step), or on a guided step, the button that does it. */
function questHint(quest: Quest | null): Hint | null {
  if (!quest)
    return null
  if (quest.done)
    return { id: `claim-${quest.step.id}`, path: '/club', targets: ['quest-claim'], label: 'Claim your reward on the Club screen', steps: true }
  const where = QUEST_TARGETS[quest.step.id]
  if (!quest.guided || !where || quest.waitUntil !== undefined)
    return null
  return { id: `quest-${quest.step.id}`, ...where, label: quest.step.label, steps: true }
}

/** The hint to show now, or null: the quest chain first, then the parts of the game not yet met. */
export function currentHint(input: HintInput): Hint | null {
  const unless = (hint: Hint | null) => (hint && input.tapped.has(hint.id) ? null : hint)
  // An opened pack is finished before anything else in the first session: the players in it are the squad.
  const pending: Hint | null = input.game.club.state.pendingPack !== null && !firstStepsDone(input.game, input.config)
    ? { id: 'pending-pack', path: '/packs', targets: ['reveal-next', 'sign-confirm', 'open-pending'], label: 'Finish opening your pack', steps: true }
    : null
  return unless(pending) ?? unless(questHint(questNow(input.game, input.config))) ?? followedHint(input.followed, input.game, input.config) ?? featureHints(input)
}

/** The sub-tab a screen opens on with no `?tab=`. */
const FIRST_TAB: Record<string, string> = { '/stadium': 'stadium', '/league': 'fixtures' }

/** How to reach a screen that is not a tab: through a button on a tab screen, or the header. */
const ENTRIES: Record<string, { via: string | null, target: string }> = {
  '/stadium': { via: '/club', target: 'stadium-link' },
  '/goals': { via: null, target: 'header-goals' },
  '/chances': { via: '/club', target: 'chances-link' },
  '/transfers': { via: '/packs', target: 'transfers-link' },
}

/**
 * The element to press now, by its `data-hint`, in order of preference: the hint's own target on its screen (or its
 * sub-tab first), or the way to that screen from here (a tab, a button on a tab screen, the header).
 */
export function hintTargets(hint: Hint, pathname: string, search: URLSearchParams): readonly string[] {
  if (pathname === hint.path) {
    // A screen with sub-tabs opens on its first one: the hint's tab is pressed first when it is another.
    if (hint.tab && (search.get('tab') ?? FIRST_TAB[hint.path]) !== hint.tab)
      return [`tab:${hint.tab}`, ...hint.targets]
    return hint.targets
  }
  // A screen opened from it (a cabinet from the arcade) carries the same step on.
  if (pathname.startsWith(`${hint.path}/`))
    return hint.targets
  const entry = ENTRIES[hint.path]
  if (!entry)
    return [`nav:${hint.path}`]
  if (entry.via === null || pathname === entry.via)
    return [entry.target]
  return [`nav:${entry.via}`]
}
