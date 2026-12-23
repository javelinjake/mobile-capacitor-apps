import type { GameResponse } from '@ld/pixel-pitch-core'
import type { ReactNode } from 'react'
import type { Hint } from '../lib/hints'
import type { IconTab } from '@/components/layout/GameChrome'
import { canUpgrade, challengePlayed, crewsUnlocked, energyAt, grandTitles, leagueName, promotionGate } from '@ld/pixel-pitch-core'
import { Link, useLocation } from 'react-router'
import { HeaderButton, ScreenHeader } from '@/components/layout/GameChrome'
import { TabsLayout } from '@/components/layout/TabsLayout'
import { markHintTapped } from '@/hooks/use-hint-settings'
import { claimable } from '../lib/claimable'
import { kitOf, nextRival } from '../lib/club'
import { useCupTies } from '../lib/cup-ties'
import { useFollowedHint } from '../lib/followed-hint'
import { wornLook } from '../lib/looks'
import { guidedTab, questNow } from '../lib/quests'
import { clubBadgeCount, readyItems } from '../lib/ready-now'
import { useServerMinute, useServerNow } from '../lib/server-clock'
import { useHint } from '../lib/use-hint'
import { useCrewStatus, useCrewWaiting } from '../queries/use-crew'
import { useCatalogue, useClub, useGameConfig } from '../queries/use-game'
import { Countdown } from './Countdown'
import { ScreenHelpButton } from './ScreenHelp'
import { Crest, Icon } from './sprites'

/** Coins, gems and tokens, always in sight at the top of the club and the shops. Tapping it opens the Shop. */
function Wallet({ game }: { game: GameResponse }) {
  const { state } = game.club
  const cells = [
    { icon: 'icons/currency_coin.png', label: 'Coins', value: state.coins.toLocaleString('en-GB') },
    { icon: 'icons/currency_gem.png', label: 'Gems', value: String(state.idle.gems) },
    { icon: 'icons/currency_token.png', label: 'Tokens', value: String(state.tokens) },
  ]
  return (
    <Link to="/shop?from=wallet" className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2" aria-label={`Wallet: ${cells.map(cell => `${cell.value} ${cell.label.toLowerCase()}`).join(', ')}. Open the shop`}>
      {cells.map(cell => (
        <span key={cell.label} className="flex h-9 items-center gap-1.5 bg-base-200 px-2 shadow-[inset_0_0_0_2px_var(--color-slate)]">
          <Icon path={cell.icon} label={cell.label} />
          <span className="font-semibold tabular-nums">{cell.value}</span>
        </span>
      ))}
      <span className="flex h-9 items-center bg-primary px-2 font-display text-xs text-primary-content" aria-hidden="true">SHOP</span>
    </Link>
  )
}

/**
 * A strip above the tab bar with the next hint and a button to the screen it is on. Skip puts this one hint away; the
 * next one still comes. Turning them all off is in Settings and on each screen's first pop-up, where it says so.
 */
function NextStep({ hint }: { hint: Hint }) {
  const stopFollowing = useFollowedHint(store => store.clear)
  const to = hint.tab ? `${hint.path}?tab=${hint.tab}` : hint.path
  return (
    <aside aria-label="Next step" className="flex items-center gap-2 border-t-4 border-slate bg-base-100 px-4 py-2">
      <span className="font-display text-xs text-primary">NEXT</span>
      <span className="min-w-0 flex-1 text-sm">{hint.label}</span>
      <button type="button" className="btn btn-ghost btn-sm min-h-11 px-2 text-muted" aria-label="Skip this hint" onClick={() => (hint.id.startsWith('follow-') ? stopFollowing() : markHintTapped(hint.id))}>Skip</button>
      <Link to={to} className="btn btn-primary btn-sm min-h-11">Go</Link>
    </aside>
  )
}

/** The squad header's count to kick-off: its own component, so only it redraws every second, not the whole tab bar. */
function KickoffIn({ game }: { game: GameResponse }) {
  const now = useServerNow(game)
  return <Countdown to={game.club.state.league.nextKickoffAt} now={now} />
}

/**
 * The game's five tabs, each with an icon and a count of what is waiting there, and the header above them: the club's
 * crest and money on the club screen, a line about what the screen is for on the others, Goals and Settings on the
 * right everywhere. The tabs live here, with the game; the layout that draws them is the app's.
 */
export function GameTabs() {
  const { data: game } = useClub()
  const config = useGameConfig()
  const { data: catalogue } = useCatalogue()
  const { pathname } = useLocation()
  // The server's time to the minute: the game's `now` is the last sync, so on a long session energy and the stadium
  // would not move until the next one.
  const now = useServerMinute(game)

  const items = game ? readyItems(game, config, catalogue ?? [], now) : []
  // A chest from the crew games: asked about only once crews are open and the player is in one.
  const crews = useCrewStatus()
  const inCrew = Boolean(game && crewsUnlocked(game.club.state.league.tier, config) && crews.data?.crew)
  const crewWaiting = useCrewWaiting(inCrew)
  const waiting = game ? claimable(game, config, catalogue ?? []) : { goals: 0, pass: 0, album: 0 }
  const { state } = game?.club ?? {}
  // The club tab counts what there is to collect and what there is to play: Big Chances and today's challenge.
  const toPlay = game && state ? state.chances.length + (challengePlayed(state, now, config) ? 0 : 1) : 0
  // Players with the spare copies for their next star: merging is free and only ever helps, so it is worth a badge.
  const merges = game ? game.cards.filter(card => canUpgrade(card, config)).length : 0
  // Cup ties that can be played now: today's level-cup tie (or its shoot-out) and the All-Comers ties left today.
  const cupTie = useCupTies(game, now, config)?.ready ?? 0
  // While the quest chain is on its first (guided) steps, only the tab the step leads to has a badge: one thing to do,
  // not three. Once the step is done, that is the club screen, where it is claimed.
  const quest = game ? questNow(game, config) : null
  const guided = guidedTab(quest)
  const only = (to: string, count: number) => (guided === null || guided === to ? count : 0)
  const all: IconTab[] = [
    { to: '/club', label: 'Club', icon: 'club', badge: only('/club', clubBadgeCount(items) + toPlay) },
    { to: '/packs', label: 'Packs', icon: 'packs', badge: only('/packs', state ? state.idle.shelfPacks + state.starPacks : 0) },
    { to: '/squad', label: 'Squad', icon: 'squad', badge: only('/squad', merges) },
    { to: '/arcade', label: 'Arcade', icon: 'arcade', badge: only('/arcade', game && state ? energyAt(state, config, now) : 0) },
    { to: '/league', label: 'Leagues', icon: 'league', badge: only('/league', (inCrew && crewWaiting.any ? 1 : 0) + cupTie) },
  ]
  // The tab the next hint goes through pulses (the hint layer puts its finger on it), and says so to a screen reader.
  const { hint, targets } = useHint()
  const tabs = all.map(tab => ({ ...tab, guided: targets[0] === `nav:${tab.to}` }))

  // The "i" for the screen's help, where the header has room for it (the club's name needs the room on Club; the
  // league and the squad have theirs on the screen).
  const help = pathname === '/packs' || pathname === '/arcade' ? <ScreenHelpButton /> : null
  const end = (
    <>
      {help}
      <HeaderButton to="/goals" label="Goals and League Pass" icon="goals" count={only('/goals', waiting.goals + waiting.pass)} />
      <HeaderButton to="/settings" label="Settings" icon="settings" />
    </>
  )

  let header: ReactNode = <ScreenHeader title="Pixel Pitch" end={end} />
  if (game && state) {
    const wallet = <Wallet game={game} />
    const rival = nextRival(game, config)
    const screen = pathname.split('/')[1]
    if (screen === 'club') {
      header = (
        <ScreenHeader
          highlight
          title={game.club.name}
          sub={`${leagueName(state.league.tier, config)} · ${state.league.points}/${promotionGate(state.league.tier, config)} pts`}
          crest={<Link to="/club/look" aria-label="Club look: kits and crest" className="block"><Crest crest={game.club.crest} kit={kitOf(game)} scale={3} label={`${game.club.name} crest`} stars={grandTitles(state.league.tier, config)} frame={wornLook(state, 'frame', config)?.colours} /></Link>}
          end={end}
          below={wallet}
        />
      )
    }
    else if (screen === 'packs') {
      header = <ScreenHeader title="Packs" sub="Sign players · three to a pack" end={end} below={wallet} />
    }
    else if (screen === 'arcade') {
      header = <ScreenHeader title="Arcade" sub="Win tokens for position offers" end={end} below={wallet} />
    }
    else if (screen === 'squad') {
      header = (
        <ScreenHeader
          title="Squad"
          sub={(
            <>
              {`Next: ${rival.name} in `}
              <KickoffIn game={game} />
            </>
          )}
          end={end}
        />
      )
    }
    else if (screen === 'league') {
      const left = Math.max(0, promotionGate(state.league.tier, config) - state.league.points)
      header = <ScreenHeader title={leagueName(state.league.tier, config)} sub={`${left} ${left === 1 ? 'pt' : 'pts'} to go up · no relegation`} end={end} />
    }
  }

  // A player who has just finished something elsewhere (their first match, say) is told what is next and where: while
  // the way there is a tab. Not once they are on its screen, where the finger is on the button itself.
  const next = hint && targets[0]?.startsWith('nav:') ? <NextStep hint={hint} /> : null
  return <TabsLayout items={tabs} header={header} above={next} />
}
