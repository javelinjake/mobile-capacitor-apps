import type { GameResponse } from '@ld/pixel-pitch-core'
import type { ReactNode } from 'react'
import type { Hint } from '../lib/hints'
import type { IconTab } from '@/components/layout/GameChrome'
import { grandTitles, leagueName, promotionGate } from '@ld/pixel-pitch-core'
import { useCountUp, useReducedEffects } from '@ld/react-utils'
import { Link, useLocation } from 'react-router'
import { HeaderButton, ScreenHeader } from '@/components/layout/GameChrome'
import { TabsLayout } from '@/components/layout/TabsLayout'
import { markHintTapped } from '@/hooks/use-hint-settings'
import { kitOf, nextRival } from '../lib/club'
import { useCrewJobs } from '../lib/crew-jobs'
import { useCupTies } from '../lib/cup-ties'
import { useFollowedHint } from '../lib/followed-hint'
import { wornLook } from '../lib/looks'
import { questNow } from '../lib/quests'
import { readyItems } from '../lib/ready-now'
import { useServerMinute, useServerNow } from '../lib/server-clock'
import { tabDots } from '../lib/tab-dots'
import { useHint } from '../lib/use-hint'
import { useCatalogue, useClub, useGameConfig } from '../queries/use-game'
import { Countdown } from './Countdown'
import { ScreenHelpButton } from './ScreenHelp'
import { Crest, Icon } from './sprites'

/** Coins, gems and tokens, always in sight at the top of the club and the shops. Tapping it opens the Shop. */
function Wallet({ game }: { game: GameResponse }) {
  const { state } = game.club
  // What was just collected counts up into the balance, so the player sees where it went.
  const jump = useReducedEffects()
  const coins = useCountUp(state.coins, { jump })
  const gems = useCountUp(state.idle.gems, { jump })
  const tokens = useCountUp(state.tokens, { jump })
  const cells = [
    { icon: 'icons/currency_coin.png', label: 'Coins', value: state.coins, shown: coins },
    { icon: 'icons/currency_gem.png', label: 'Gems', value: state.idle.gems, shown: gems },
    { icon: 'icons/currency_token.png', label: 'Tokens', value: state.tokens, shown: tokens },
  ]
  return (
    <Link to="/shop?from=wallet" className="grid grid-cols-[1.35fr_1fr_1fr_auto] gap-1.5" aria-label={`Wallet: ${cells.map(cell => `${cell.value.toLocaleString('en-GB')} ${cell.label.toLowerCase()}`).join(', ')}. Open the shop`}>
      {cells.map(cell => (
        <span key={cell.label} className="flex h-11 min-w-0 items-center gap-1.5 bg-base-200 px-1.5 shadow-[inset_0_0_0_2px_var(--color-slate)]">
          <span className="shrink-0"><Icon path={cell.icon} label={cell.label} /></span>
          <span className="font-semibold tabular-nums">{cell.shown.toLocaleString('en-GB')}</span>
        </span>
      ))}
      <span className="flex h-11 items-center bg-raised px-2 font-display text-xs shadow-[inset_0_0_0_2px_var(--color-slate-light)]" aria-hidden="true">SHOP</span>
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

  const { state } = game?.club ?? {}
  const cups = useCupTies(game, now, config)
  const crew = useCrewJobs(game, config, now)
  const dots = game ? tabDots({ game, config, now, items: readyItems(game, config, catalogue ?? [], now), cups, crew, quest: questNow(game, config) }) : null
  const all: IconTab[] = [
    { to: '/club', label: 'Club', icon: 'club', waiting: dots?.['/club'] },
    { to: '/packs', label: 'Packs', icon: 'packs', waiting: dots?.['/packs'] },
    { to: '/squad', label: 'Squad', icon: 'squad' },
    { to: '/arcade', label: 'Arcade', icon: 'arcade' },
    { to: '/league', label: 'Leagues', icon: 'league', waiting: dots?.['/league'] },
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
      <HeaderButton to="/goals" label="Goals and League Pass" icon="goals" waiting={dots?.['/goals']} />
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
