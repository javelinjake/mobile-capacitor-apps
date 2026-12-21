import type { CrewLock } from '@ld/pixel-pitch-core'
import { crewsUnlocked, crewUnlockName, leagueName } from '@ld/pixel-pitch-core'
import { EmptyState, LoadingState } from '@ld/ui'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { SocialSignInButtons } from '@/components/auth/SocialSignInButtons'
import { socialProviders } from '@/lib/auth/social'

import { trackCrewChange } from '../../lib/crew-telemetry'
import { useCrewStatus } from '../../queries/use-crew'
import { useClub, useGameConfig } from '../../queries/use-game'
import { AccountGiftLine } from '../AccountGift'
import { CrewHome } from './CrewHome'
import { CrewJoin } from './CrewJoin'

/** "2 promotions away". */
const away = (tier: number, unlockTier: number) => `${unlockTier - tier} ${unlockTier - tier === 1 ? 'promotion' : 'promotions'} away`

/** Why crews are not open yet, and what opens them. */
function CrewLocked({ lock }: { lock: CrewLock }) {
  const config = useGameConfig()
  const club = useClub().data
  const unlock = crewUnlockName(config)
  return (
    <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Crews">
      <h2>Crews</h2>
      <span>Team up with up to 19 other players for the weekly crew games: a Super Computer to beat together, and other crews to take on.</span>
      {lock === 'league'
        ? <span className="text-primary">{`Crews open at ${unlock}.${club ? ` You're in ${leagueName(club.club.state.league.tier, config)}: ${away(club.club.state.league.tier, config.crews.unlockTier)}.` : ''}`}</span>
        : lock === 'guest'
          ? (
              <>
                <span className="text-primary">Crews need an account, so your place survives a new phone.</span>
                <AccountGiftLine />
                {socialProviders().length > 0
                  ? (
                      <>
                        <SocialSignInButtons from="crews-tab" />
                        <Link to="/register?link=1" className="link self-center text-sm">Use email instead</Link>
                      </>
                    )
                  : <Link to="/register?link=1" className="btn btn-primary min-h-11">Save your club</Link>}
              </>
            )
          : <span className="text-primary">Found your club first.</span>}
    </section>
  )
}

/** The Crew side of the Leagues tab: locked, finding a crew, or the player's crew. */
export function CrewTab() {
  const status = useCrewStatus()
  const config = useGameConfig()
  const tier = useClub().data?.club.state.league.tier ?? 0
  // A promotion arrives with the club's sync: a status cached before it still says "locked", so ask again.
  const stale = status.data?.locked === 'league' && crewsUnlocked(tier, config)
  const { refetch } = status
  useEffect(() => {
    if (stale)
      void refetch()
  }, [stale, refetch])
  // Joining and leaving, however it happened (a tap here, or a request accepted while away).
  const crewId = status.data ? status.data.crew?.crew.id ?? null : undefined
  const members = status.data?.crew?.crew.members ?? 0
  const last = useRef<string | null | undefined>(undefined)
  useEffect(() => {
    if (crewId === undefined)
      return
    trackCrewChange(last.current, crewId, members)
    last.current = crewId
  }, [crewId, members])
  if (status.isPending)
    return <LoadingState message="Loading your crew…" />
  if (status.isError || !status.data)
    return <EmptyState title="Could not load crews" body="Check your connection and try again." />
  const data = status.data
  if (data.crew)
    return <CrewHome crew={data.crew} />
  if (data.locked)
    return <CrewLocked lock={data.locked} />
  return <CrewJoin status={data} />
}
