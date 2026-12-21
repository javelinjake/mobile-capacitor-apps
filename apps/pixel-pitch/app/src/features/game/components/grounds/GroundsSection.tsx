import type { GameResponse } from '@ld/pixel-pitch-core'
import { groundLevel, nextGroundLevel, openBuildings, stadiumPile } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../../api/game-api'
import { kitOf } from '../../lib/club'
import { buildName, buildTime, groundEffectText } from '../../lib/grounds'
import { useServerNow } from '../../lib/server-clock'
import { useGameAction } from '../../mutations/use-game-action'
import { useGameConfig } from '../../queries/use-game'
import { AcademyIntake } from './AcademyIntake'
import { BuildButton } from './BuildButton'
import { GroundsPicture } from './GroundsPicture'
import { LockedBuilding } from './LockedBuilding'
import { TrainingSlots } from './TrainingSlots'

/**
 * The buildings beside the stadium: the plots drawn by level, and a card for each with what the next level does, what
 * it costs and how long it takes. A plot opens at its league level: until then its card is greyed with a lock, and a
 * tap says what it will do and when it opens. One build at a time, stands included; the stadium's pile pays too.
 */
export function GroundsSection({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const toast = useToast()
  const build = useGameAction((input: { id: string, level: number }) => gameApi.buildGround(input.id, input.level))
  const { state } = game.club
  const now = useServerNow(game)
  const pile = stadiumPile(state, config, now)
  const slot = state.grounds.build
  const busy = slot ? buildName(slot, config) : null
  const buildings = openBuildings(config)
  if (buildings.length === 0)
    return null

  return (
    <section className="flex flex-col gap-2" aria-label="Club grounds">
      <div className="flex flex-col items-center gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]">
        <GroundsPicture grounds={state.grounds} tier={state.league.tier} config={config} kit={kitOf(game)} />
      </div>
      {buildings.map((building) => {
        if (state.league.tier < building.unlockTier)
          return <LockedBuilding key={building.id} building={building} game={game} config={config} />
        const level = groundLevel(state, building.id)
        const next = nextGroundLevel(state, building.id, config)
        return (
          <div key={building.id} className="flex flex-col gap-1.5 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label={building.name} role="group">
            <div className="flex items-baseline justify-between">
              <span className="font-bold">{building.name}</span>
              <span className="text-sm tabular-nums">{`Level ${level} of ${building.levels.length}`}</span>
            </div>
            <span className="text-sm text-muted">{building.blurb}</span>
            {level > 0 ? <span className="text-sm">{`Now: ${groundEffectText(building.id, building.levels[level - 1], config)}`}</span> : null}
            {building.id === 'training' ? <TrainingSlots game={game} /> : null}
            {building.id === 'academy' ? <AcademyIntake game={game} /> : null}
            {next
              ? (
                  <>
                    <span className="text-sm">{`Level ${next.level}: ${groundEffectText(building.id, next, config)}`}</span>
                    <BuildButton
                      label={`the ${building.name}`}
                      level={next.level}
                      cost={next.cost}
                      details={[buildTime(next.buildMinutes)]}
                      short={next.cost - state.coins - pile}
                      busy={busy}
                      pending={build.isPending}
                      hint={`build-${building.id}`}
                      onBuild={() => build.mutate({ id: building.id, level: next.level }, {
                        onSuccess: result => toast.push(result.readyAt > result.now ? `${buildName({ kind: 'ground', id: building.id, level: next.level }, config)}: ready in ${buildTime(next.buildMinutes)}` : `${buildName({ kind: 'ground', id: building.id, level: next.level }, config)} built`, 'success'),
                        onError: error => toast.push(formatError(error), 'error'),
                      })}
                    />
                  </>
                )
              : <span className="text-sm text-success">Built in full</span>}
          </div>
        )
      })}
    </section>
  )
}
