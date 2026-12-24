import type { FormationId, LineupScore, Position } from '@ld/pixel-pitch-core'
import type { SquadCard } from '../../lib/club'
import { FORMATIONS, positionFit } from '@ld/pixel-pitch-core'
import { nationName, shortName } from '../../lib/chemistry'
import { fitTone } from '../../lib/squad'
import { useGameConfig } from '../../queries/use-game'
import { PlayerSprite } from '../sprites'
import { ChemPips, NationFlag } from './Chemistry'

const LINE_Y: Record<Position, number> = { FWD: 16, MID: 41, DEF: 64, GK: 86 }

/** Where each slot sits on the half pitch, in percent: one row per line, spread evenly. */
function slotPositions(formation: FormationId) {
  const roles = FORMATIONS[formation].roles
  return roles.map((role, index) => {
    const line = roles.map((entry, at) => ({ entry, at })).filter(item => item.entry === role)
    const order = line.findIndex(item => item.at === index)
    return { role, x: ((order + 1) / (line.length + 1)) * 100, y: LINE_Y[role] }
  })
}

/** What the colours and pips on the pitch mean. */
export function PitchKey() {
  const { chemistry: rules } = useGameConfig()
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-sm" aria-label="What the colours mean">
      <span>
        <span className="bg-success px-1 font-bold text-success-content">70</span>
        {' own position'}
      </span>
      <span>
        <span className="bg-warning px-1 font-bold text-warning-content">63</span>
        {' near their position: 90% or 75%'}
      </span>
      <span>
        <span className="bg-error px-1 font-bold text-error-content">39</span>
        {' out of position: 55%'}
      </span>
      <span className="flex items-center gap-1">
        <ChemPips pips={2} max={rules.maxPips} />
        {' chemistry'}
      </span>
    </div>
  )
}

/**
 * The five on the half pitch. Each shirt carries what they play at in this slot (coloured by how well they suit it),
 * their flag, their initial and surname (two players can share a surname), and their chemistry pips underneath. The key to
 * the colours goes under it unless the screen keeps it elsewhere (`legend`).
 */
export function LineupPitch({ formation, lineup, byId, score, kit, legend = true, onSlot }: {
  formation: FormationId
  lineup: ReadonlyArray<string | null>
  byId: ReadonlyMap<string, SquadCard>
  score: LineupScore
  kit: readonly [string, string]
  legend?: boolean
  onSlot: (slot: number) => void
}) {
  const { chemistry: rules } = useGameConfig()
  return (
    <>
      <section
        aria-label="Pitch"
        className="relative h-84 overflow-hidden shadow-[inset_0_0_0_3px_var(--color-slate)]"
        style={{ background: 'repeating-linear-gradient(0deg, var(--color-pitch) 0 36px, var(--color-pitch-dark) 36px 72px)' }}
      >
        <div aria-hidden="true" className="absolute top-0 left-1/2 h-11 w-24 -translate-x-1/2 rounded-b-full border-2 border-t-0 border-white/45" />
        <div aria-hidden="true" className="absolute bottom-0 left-1/2 h-14 w-38 -translate-x-1/2 border-2 border-b-0 border-white/45" />
        {slotPositions(formation).map(({ role, x, y }, slot) => {
          const cardId = lineup[slot]
          const entry = cardId ? byId.get(cardId) : undefined
          const fit = entry ? positionFit(entry.player, role) : 0
          const pips = score.slots[slot]?.pips ?? 0
          return (
            <button
              key={`${formation}-${role}-${x}`}
              type="button"
              aria-label={entry
                ? `${role}: ${entry.player.name}, a ${entry.player.position} from ${nationName(entry.player.nation)}, rated ${entry.fielded.rating}, plays at ${Math.round(entry.fielded.rating * fit)} here, chemistry ${pips} of ${rules.maxPips}`
                : `${role}: empty`}
              className="absolute flex min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 flex-col items-center"
              style={{ left: `${x}%`, top: `${y}%` }}
              onClick={() => onSlot(slot)}
            >
              {entry
                ? (
                    <>
                      {/* The rating sits on the sprite's corner, so a slot is one sprite and one name tall and rows never overlap. */}
                      <span className="relative">
                        <PlayerSprite player={entry.player} kit={kit} role={role} scale={2} shirt={entry.shirt} />
                        <span className={`absolute -top-1.5 -right-6 min-w-7 px-1 text-center text-sm leading-5 font-bold tabular-nums ${fitTone(fit)}`}>
                          {Math.round(entry.fielded.rating * fit)}
                        </span>
                        <NationFlag nation={entry.player.nation} className="absolute -top-0.5 -left-5" />
                      </span>
                      <span className="mt-0.5 flex max-w-24 flex-col items-center bg-base-200/90 px-1.5 pb-0.5">
                        <span className="max-w-full truncate text-sm leading-5 font-semibold text-white">{shortName(entry.player.name)}</span>
                        <ChemPips pips={pips} max={rules.maxPips} />
                      </span>
                    </>
                  )
                : <span className="flex h-11 w-11 items-center justify-center border-2 border-dashed border-white/60 bg-base-200/50 font-bold">{role}</span>}
            </button>
          )
        })}
      </section>
      {legend ? <PitchKey /> : null}
    </>
  )
}
