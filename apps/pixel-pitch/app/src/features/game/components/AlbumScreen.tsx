import type { AlbumSet, GameResponse } from '@ld/pixel-pitch-core'
import { albumPower, albumSets, isSetComplete, NATIONS } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { formatPercent } from '@ld/utils/number/format-number'
import { useMemo, useState } from 'react'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../api/game-api'
import { kitOf } from '../lib/club'
import { useGameAction } from '../mutations/use-game-action'
import { useCatalogue, useGameConfig } from '../queries/use-game'
import { RewardText } from './RewardText'
import { PlayerSprite } from './sprites'
import { NationFlag } from './squad/Chemistry'

const surname = (name: string) => name.split(' ').at(-1) ?? name

/**
 * The collection book: album teams of six by nation, each mixing top and bottom players. Each finished team is +1% team
 * power and a reward, and team-mates who start together earn line-up chemistry. The teams the player has started come
 * first; the rest are folded by nation, as a page of empty places says nothing.
 */
export function AlbumScreen({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const toast = useToast()
  const { data: catalogue, lookup } = useCatalogue()
  const { state } = game.club
  const kit = kitOf(game)
  const claim = useGameAction((setId: string) => gameApi.claimAlbumSet(setId))
  const sets = useMemo(() => albumSets(catalogue ?? [], config), [catalogue, config])
  const collected = useMemo(() => new Set(state.album.collected), [state.album.collected])
  const power = albumPower(state, config)
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set())

  const haveOf = (set: AlbumSet) => set.playerIds.filter(id => collected.has(id)).length
  // Finished teams first, then the fullest: the ones worth looking at.
  const started = sets.filter(set => haveOf(set) > 0).sort((a, b) => haveOf(b) / b.playerIds.length - haveOf(a) / a.playerIds.length)

  const page = (set: AlbumSet) => {
    const have = haveOf(set)
    const complete = isSetComplete(set, collected)
    const claimed = state.album.claimed.includes(set.id)
    return (
      <li key={set.id} className={`flex flex-col gap-2 border-2 p-2 ${complete ? 'border-primary bg-base-100' : 'border-slate bg-base-100'}`} aria-label={set.name}>
        <div className="flex items-baseline justify-between">
          <span className="text-lg">{`${set.name} team`}</span>
          <span className="tabular-nums text-muted">{`${have}/${set.playerIds.length}`}</span>
        </div>
        <ul className="grid grid-cols-6 gap-1">
          {set.playerIds.map((id) => {
            const player = lookup(id)
            const owned = collected.has(id)
            return (
              <li key={id} className="flex flex-col items-center" aria-label={owned && player ? player.name : 'Not collected yet'}>
                <span className={owned ? '' : 'opacity-25 brightness-0'}>{player ? <PlayerSprite player={player} kit={kit} scale={2} /> : null}</span>
                <span className="max-w-full truncate text-xs text-muted">{owned && player ? surname(player.name) : '???'}</span>
              </li>
            )
          })}
        </ul>
        {complete
          ? (
              <div className="flex items-center justify-between">
                <RewardText reward={config.album.reward} />
                <button type="button" data-sound="collect" className="btn btn-sm btn-primary min-h-11" disabled={claimed || claim.isPending} onClick={() => claim.mutate(set.id, { onError: error => toast.push(formatError(error), 'error') })}>
                  {claimed ? 'Claimed' : 'Claim'}
                </button>
              </div>
            )
          : null}
      </li>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-1 border-2 border-slate bg-base-100 p-3" aria-label="Album progress">
        <div className="flex items-baseline justify-between">
          <h2>Album</h2>
          <span className="tabular-nums">{`${state.album.completed} / ${sets.length} teams`}</span>
        </div>
        <span className={power > 0 ? 'text-success' : 'text-muted'}>{`Team power ${formatPercent(power, { signed: true })}`}</span>
        <span className="text-muted">{`Each page is a team of ${config.album.setSize} from one nation, top players and bottom. Players you pull stay in the book even if you sell them. Finish a team for a reward and ${formatPercent(config.album.bonusPerSet, { signed: true })} team power.`}</span>
        <span className="text-sm text-success">Team-mates who start together also earn line-up chemistry: see the squad's pitch.</span>
      </section>

      {started.length > 0
        ? (
            <section className="flex flex-col gap-2" aria-label="Teams you have started">
              <h2>Started</h2>
              <ul className="flex flex-col gap-2">{started.map(page)}</ul>
            </section>
          )
        : null}

      <section className="flex flex-col gap-2" aria-label="Teams to start">
        <h2>{started.length > 0 ? 'Still to start' : 'Teams to collect'}</h2>
        {[...NATIONS, 'Internationals'].map((nation, position) => {
          const nationIndex = position < NATIONS.length ? position : -1
          const group = sets.filter(set => set.nation === nationIndex && haveOf(set) === 0)
          if (group.length === 0)
            return null
          const shown = open.has(nation)
          return (
            <div key={nation} className="flex flex-col gap-2">
              <button type="button" className="flex min-h-12 items-center gap-2 bg-base-100 px-3 text-left shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-expanded={shown} onClick={() => setOpen(current => new Set(shown ? [...current].filter(entry => entry !== nation) : [...current, nation]))}>
                {position < NATIONS.length ? <NationFlag nation={position} /> : null}
                <span className="min-w-0 flex-1 truncate">{nation}</span>
                <span className="text-sm text-muted">{`${group.length} ${group.length === 1 ? 'team' : 'teams'}`}</span>
                <span className="w-4 text-center text-muted" aria-hidden="true">{shown ? '−' : '+'}</span>
              </button>
              {shown ? <ul className="flex flex-col gap-2" aria-label={nation}>{group.map(page)}</ul> : null}
            </div>
          )
        })}
      </section>
    </div>
  )
}
