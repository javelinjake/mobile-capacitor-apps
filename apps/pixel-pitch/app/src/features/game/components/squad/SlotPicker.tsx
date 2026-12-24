import type { FormationId } from '@ld/pixel-pitch-core'
import type { SquadCard } from '../../lib/club'
import { FORMATIONS, positionFit, scoreLineup, teamName } from '@ld/pixel-pitch-core'
import { formatPercent } from '@ld/utils/number/format-number'
import { useMemo, useState } from 'react'
import { linkWords, shortName, signed, splitChange } from '../../lib/chemistry'
import { fitTone, placeIn } from '../../lib/squad'
import { useGameConfig } from '../../queries/use-game'
import { PlayerSprite } from '../sprites'
import { NationFlag } from './Chemistry'

const chip = (on: boolean) => `flex min-h-11 shrink-0 items-center gap-1 px-2.5 text-sm font-semibold ${on ? 'bg-raised text-primary shadow-[inset_0_0_0_3px_var(--color-primary)]' : 'bg-base-100 shadow-[inset_0_0_0_2px_var(--color-slate)]'}`

/**
 * Picking a player for one slot. Every row says who is playing here now and who is already in the line-up elsewhere
 * (and where: picking them swaps the two), the player's nation and album team, and what the change does to the
 * line-up score, up or down, with why: what they add by playing and what it does to the chemistry. The best change
 * comes first. Chips narrow the list to one nation.
 */
export function SlotPicker({ formation, lineup, slot, squad, byId, bonus, kit, onPlace }: {
  formation: FormationId
  lineup: ReadonlyArray<string | null>
  slot: number
  squad: readonly SquadCard[]
  byId: ReadonlyMap<string, SquadCard>
  bonus: number
  kit: readonly [string, string]
  onPlace: (cardId: string | null) => void
}) {
  const rules = useGameConfig()
  const [nation, setNation] = useState<number | null>(null)
  const role = FORMATIONS[formation].roles[slot]

  const rows = useMemo(() => {
    const fielded = (ids: ReadonlyArray<string | null>) => ids.map(id => (id ? byId.get(id)?.fielded ?? null : null))
    const before = scoreLineup(formation, fielded(lineup), rules, bonus)
    return squad.map((entry) => {
      const from = lineup.indexOf(entry.card.id)
      const ids = placeIn(lineup, slot, entry.card.id)
      const after = scoreLineup(formation, fielded(ids), rules, bonus)
      const others = ids.flatMap((id, at) => {
        const other = at !== slot && id ? byId.get(id) : undefined
        return other ? [{ fielded: other.fielded, name: other.player.name }] : []
      })
      return {
        entry,
        fit: positionFit(entry.player, role),
        status: from === slot ? 'here' as const : from >= 0 ? 'elsewhere' as const : 'bench' as const,
        from,
        before,
        after,
        change: splitChange(before, after, bonus),
        links: linkWords(entry.fielded, others),
      }
    }).sort((a, b) => Number(b.status === 'here') - Number(a.status === 'here') || b.change.total - a.change.total || b.entry.fielded.rating * b.fit - a.entry.fielded.rating * a.fit)
  }, [formation, lineup, slot, squad, byId, bonus, rules, role])

  const nations = [...new Set(squad.map(entry => entry.player.nation))].sort((a, b) => a - b)
  const occupant = lineup[slot] ? byId.get(lineup[slot]!) : undefined
  const shown = nation === null ? rows : rows.filter(row => row.entry.player.nation === nation)

  return (
    <div className="flex flex-col gap-2">
      <div role="radiogroup" aria-label="Nation" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
        <button type="button" role="radio" aria-checked={nation === null} className={chip(nation === null)} onClick={() => setNation(null)}>All</button>
        {nations.map(entry => (
          <button key={entry} type="button" role="radio" aria-checked={nation === entry} className={chip(nation === entry)} onClick={() => setNation(entry)}>
            <NationFlag nation={entry} named />
          </button>
        ))}
      </div>
      <ul className="flex flex-col">
        {shown.map(({ entry, fit, status, from, before, after, change, links }) => {
          const chemistryMoved = after.pips !== before.pips
          const chemistryTone = after.pips > before.pips ? 'text-success' : after.pips < before.pips ? 'text-error' : 'text-muted'
          return (
            <li key={entry.card.id}>
              <button
                type="button"
                className="flex min-h-11 w-full items-center gap-2 border-b border-base-300 py-1.5 text-left disabled:opacity-100"
                disabled={status === 'here'}
                aria-label={`${entry.player.name}${status === 'here' ? ', playing here now' : status === 'elsewhere' ? `, in your line-up at ${FORMATIONS[formation].roles[from]}: picking swaps them` : ''}. ${signed(change.total)} on the line-up score.`}
                onClick={() => onPlace(entry.card.id)}
              >
                <PlayerSprite player={entry.player} kit={kit} scale={2} shirt={entry.shirt} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5 leading-tight">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate">{entry.player.name}</span>
                    {status === 'here' ? <span className="bg-primary px-1 text-xs font-bold text-primary-content">PLAYING HERE</span> : null}
                    {status === 'elsewhere' ? <span className="bg-accent px-1 text-xs font-bold text-accent-content">{`IN LINE-UP · ${FORMATIONS[formation].roles[from]}`}</span> : null}
                  </span>
                  <span className="flex flex-wrap items-center gap-x-1.5 text-sm text-muted">
                    <NationFlag nation={entry.player.nation} />
                    <span>{`${entry.player.position}${entry.player.altPosition ? `/${entry.player.altPosition}` : ''} · ${entry.fielded.rating}, ${formatPercent(fit)} here`}</span>
                    {entry.player.team ? <span className="text-warning">{`· ${teamName(entry.player.team)}`}</span> : null}
                  </span>
                  <span className={`text-sm ${chemistryTone}`}>
                    {status === 'here'
                      ? `Chemistry ${after.slots[slot].pips} of ${rules.chemistry.maxPips}: ${links}`
                      : `${chemistryMoved ? `Chemistry ${before.pips} → ${after.pips}` : `Chemistry stays ${after.pips}`} · ${links}`}
                  </span>
                  {status === 'elsewhere' ? <span className="text-xs text-muted">{occupant ? `Swaps: ${shortName(occupant.player.name)} goes to ${FORMATIONS[formation].roles[from]}.` : `Moves here from ${FORMATIONS[formation].roles[from]}.`}</span> : null}
                </span>
                <span className="flex flex-col items-end gap-1">
                  <span className={`px-1 tabular-nums ${fitTone(fit)}`}>{Math.round(entry.fielded.rating * fit)}</span>
                  {status === 'here'
                    ? null
                    : (
                        <span
                          className={`px-1 text-sm font-bold tabular-nums ${change.total > 0.05 ? 'bg-success text-success-content' : change.total < -0.05 ? 'bg-error text-error-content' : 'bg-base-300 text-muted'}`}
                          title={`Playing ${signed(change.play)}, chemistry ${signed(change.chemistry)}`}
                        >
                          {signed(change.total)}
                        </span>
                      )}
                </span>
              </button>
            </li>
          )
        })}
        {shown.length === 0 ? <li className="py-4 text-center text-muted">Nobody from there in your squad.</li> : null}
        {lineup[slot] ? <li><button type="button" className="btn btn-ghost min-h-11 w-full" onClick={() => onPlace(null)}>Leave this slot empty</button></li> : null}
      </ul>
    </div>
  )
}
