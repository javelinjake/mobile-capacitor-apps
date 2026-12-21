import type { GameResponse } from '@ld/pixel-pitch-core'
import { cheapestStand, groundDecor, nextStandLevel, stadiumPile, stadiumRate } from '@ld/pixel-pitch-core'
import { useReducedEffects } from '@ld/react-utils'
import { useToast } from '@ld/ui'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../api/game-api'
import { kitOf } from '../lib/club'
import { buildName, buildsWaiting, buildTime } from '../lib/grounds'
import { wornLook } from '../lib/looks'
import { useServerNow } from '../lib/server-clock'
import { useGameAction } from '../mutations/use-game-action'
import { useGameConfig } from '../queries/use-game'
import { BuildButton } from './grounds/BuildButton'
import { BuildStatus } from './grounds/BuildStatus'
import { ClubProjects } from './grounds/ClubProjects'
import { GroundsSection } from './grounds/GroundsSection'
import { PP_BUILD_MS, StadiumPicture } from './StadiumPicture'
import { SubTabs } from './SubTabs'

type GroundsTab = 'stadium' | 'grounds' | 'projects'

const amount = (value: number) => value.toLocaleString('en-GB')

/**
 * The club's grounds, a page of its own, in two tabs: the Stadium (the ground drawn as it stands, what it makes an hour,
 * the four stands, each built up a level at a time in any order) and the Club grounds, the buildings beside it
 * (`GroundsSection`). What is going up in the one build slot shows above both. A level pays its
 * coins an hour from then on; the coins piled up are collected first, so nothing is lost. Building puts a site on the
 * stand (scaffold, a crane, a digger) while the server answers, then the new row of seats fades in. Early levels are
 * built at once; later ones take time in the one build slot, and the site stays until they are done.
 */
export function StadiumScreen({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const toast = useToast()
  const now = useServerNow(game)
  const { state } = game.club
  const upgrade = useGameAction((input: { stand: string, level: number }) => gameApi.upgradeStadium(input.stand, input.level))
  const rate = stadiumRate(state.idle, config)
  const pile = stadiumPile(state, config, now)
  const most = config.stadium.stands.reduce((sum, stand) => sum + stand.cost.length, 0)
  const built = state.idle.stands.reduce((sum, value) => sum + value, 0)
  const reduced = useReducedEffects()
  const builds = useRef(0)
  const pending = state.grounds.build
  const busy = pending ? buildName(pending, config) : null
  const [search, setSearch] = useSearchParams()
  const waiting = buildsWaiting(state, config, pile)
  const asked = search.get('tab')
  const tab: GroundsTab = asked === 'grounds' && config.grounds.buildings.length > 0 ? 'grounds' : asked === 'projects' && config.matchday.switches.projects ? 'projects' : 'stadium'
  const tabs = [
    { value: 'stadium' as const, label: 'Stadium', waiting: waiting.stands },
    ...(config.grounds.buildings.length > 0 ? [{ value: 'grounds' as const, label: 'Club grounds', waiting: waiting.grounds }] : []),
    ...(config.matchday.switches.projects ? [{ value: 'projects' as const, label: 'Projects', waiting: false }] : []),
  ]
  const choose = (value: GroundsTab) => setSearch((current) => {
    const next = new URLSearchParams(current)
    next.set('tab', value)
    return next
  }, { replace: true })
  // The stand a hint points at for a first build: the cheapest level going.
  const cheapest = cheapestStand(state, config)
  // A stand going up in the build slot shows its site until it is done.
  const pendingIndex = pending?.kind === 'stand' ? config.stadium.stands.findIndex(stand => stand.id === pending.id) : -1
  // The stand being built, for the picture: `built` once the server has said yes. Cleared when the scene has played.
  const [building, setBuilding] = useState<{ index: number, built: boolean, key: number } | null>(null)
  useEffect(() => {
    if (!building?.built)
      return
    const timer = window.setTimeout(() => setBuilding(null), PP_BUILD_MS)
    return () => window.clearTimeout(timer)
  }, [building])

  return (
    <div className="flex flex-col gap-4">
      <BuildStatus game={game} />
      {tabs.length > 1 ? <SubTabs tabs={tabs} value={tab} onChange={choose} label="Grounds" /> : null}
      {tab === 'grounds' ? <GroundsSection game={game} /> : null}
      {tab === 'projects' ? <ClubProjects game={game} /> : null}
      {tab === 'stadium' ? standsTab() : null}
    </div>
  )

  function standsTab() {
    return (
      <>
        <section className="flex flex-col items-center gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Your ground">
          <StadiumPicture key={building?.key} stands={state.idle.stands} tier={state.league.tier} config={config} kit={kitOf(game)} pitch={wornLook(state, 'pitch', config)} banner={wornLook(state, 'banner', config)} decor={groundDecor(state, config).map(entry => entry.projectId)} scale={5} building={building ?? (pendingIndex >= 0 ? { index: pendingIndex, built: false } : undefined)} />
          {building ? <span className="sr-only" role="status">{`Building the ${config.stadium.stands[building.index]?.name ?? 'stand'}`}</span> : null}
          <div className="flex w-full items-baseline justify-between">
            <span className="font-bold">{`${amount(rate)} coins an hour`}</span>
            <span className="text-sm text-muted">{`${built} of ${most} levels built`}</span>
          </div>
          {pile > 0 ? <span className="w-full text-sm text-muted">{`${amount(pile)} coins waiting: building collects them first.`}</span> : null}
        </section>

        <section className="flex flex-col gap-2" aria-label="Stands">
          <p className="text-sm text-muted">Build the stands in any order. The corners fill in by themselves between two stands.</p>
          {config.stadium.stands.map((stand, index) => {
            const level = state.idle.stands[index] ?? 0
            const next = nextStandLevel(state, index, config)
            const short = next ? next.cost - state.coins - pile : 0
            return (
              <div key={stand.id} className="flex flex-col gap-1.5 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]">
                <div className="flex items-baseline justify-between">
                  <span className="font-bold">{stand.name}</span>
                  <span className="text-sm tabular-nums">{`Level ${level} of ${stand.cost.length}`}</span>
                </div>
                <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${stand.cost.length}, 1fr)` }} aria-hidden="true">
                  {stand.cost.map((_, at) => <span key={at} className={`h-2 ${at < level ? 'bg-primary' : 'bg-base-200'}`} />)}
                </div>
                {next
                  ? (
                      <BuildButton
                        label={`the ${stand.name}`}
                        level={next.level}
                        cost={next.cost}
                        details={[`+${next.coinsPerHour}/h`, ...(next.buildMinutes > 0 ? [buildTime(next.buildMinutes)] : [])]}
                        short={short}
                        busy={busy}
                        pending={upgrade.isPending || building !== null}
                        hint={stand.id === cheapest ? 'build-stand' : undefined}
                        onBuild={() => {
                          builds.current += 1
                          const key = builds.current
                          if (!reduced)
                            setBuilding({ index, built: false, key })
                          upgrade.mutate({ stand: stand.id, level: next.level }, {
                            onSuccess: (result) => {
                              if (result.readyAt > result.now) {
                              // Timed: the site stays up (from the build slot) until it is done.
                                setBuilding(null)
                                toast.push(`${stand.name} level ${next.level}: ready in ${buildTime(next.buildMinutes)}`, 'success')
                                return
                              }
                              if (!reduced)
                                setBuilding({ index, built: true, key })
                              toast.push(`${stand.name} level ${next.level}: +${next.coinsPerHour} coins an hour`, 'success')
                            },
                            onError: (error) => {
                              setBuilding(null)
                              toast.push(formatError(error), 'error')
                            },
                          })
                        }}
                      />
                    )
                  : <span className="text-sm text-success">Built in full</span>}
              </div>
            )
          })}
        </section>
      </>
    )
  }
}
