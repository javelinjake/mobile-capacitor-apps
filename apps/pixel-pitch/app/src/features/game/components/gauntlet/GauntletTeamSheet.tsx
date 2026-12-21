import type { FormationId, GameResponse, GauntletLadderId, GauntletOpponent } from '@ld/pixel-pitch-core'
import { BottomSheet } from '@ld/mobile-ui'
import { albumPower, FORMATION_IDS, FORMATIONS, gauntletAutoPick, gauntletRule, rulePlayers, ruleProblems, scoreLineup } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { formatPercent } from '@ld/utils/number/format-number'
import { useMemo, useState } from 'react'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../../api/game-api'
import { kitOf, squadCards } from '../../lib/club'
import { LADDER_RULE, teamOdds } from '../../lib/gauntlet'
import { placeIn } from '../../lib/squad'
import { useGameAction } from '../../mutations/use-game-action'
import { useCatalogue, useGameConfig } from '../../queries/use-game'
import { LineupPitch } from '../squad/LineupPitch'
import { SavedSides } from '../squad/SavedSides'
import { SlotPicker } from '../squad/SlotPicker'

interface Team { formation: FormationId, lineup: Array<string | null> }

/**
 * Picking the Gauntlet team for a ladder: a formation, the five on the pitch (tap a place to change who plays it), the
 * ladder's rule checked as it changes, and the odds against the next opponent. The league line-up is untouched. Only
 * a team that meets the rule can be used.
 */
export function GauntletTeamSheet({ open, game, ladder, week, opponent, team, onUse, onClose }: {
  open: boolean
  game: GameResponse
  ladder: GauntletLadderId
  week: number
  opponent: GauntletOpponent
  team: Team
  onUse: (team: Team) => void
  onClose: () => void
}) {
  const config = useGameConfig()
  const { lookup } = useCatalogue()
  const { state } = game.club
  const [draft, setDraft] = useState<Team>(team)
  const toast = useToast()
  const save = useGameAction((name: string) => gameApi.setLineup(draft.formation, draft.lineup, name))
  const [slot, setSlot] = useState<number | null>(null)
  const squad = useMemo(() => squadCards(game, lookup, config), [game, lookup, config])
  const byId = useMemo(() => new Map(squad.map(entry => [entry.card.id, entry])), [squad])
  const bonus = albumPower(state, config)
  const ctx = { state, cards: game.cards, players: lookup, config }
  const score = scoreLineup(draft.formation, draft.lineup.map(id => (id ? byId.get(id)?.fielded ?? null : null)), config, bonus)
  const problems = ruleProblems(rulePlayers(draft.lineup, game.cards, lookup, config), gauntletRule(ladder))
  const odds = problems.length === 0 && !draft.lineup.includes(null) ? teamOdds(ctx, ladder, week, opponent, draft) : null
  const kit = kitOf(game)

  const close = () => {
    setSlot(null)
    onClose()
  }

  return (
    <BottomSheet open={open} title={slot !== null ? `Pick a ${FORMATIONS[draft.formation].roles[slot]}` : 'Gauntlet team'} onClose={close}>
      {slot !== null
        ? (
            <div className="flex flex-col gap-2">
              <SlotPicker
                formation={draft.formation}
                lineup={draft.lineup}
                slot={slot}
                squad={squad}
                byId={byId}
                bonus={bonus}
                kit={kit}
                onPlace={(cardId) => {
                  setDraft({ ...draft, lineup: placeIn(draft.lineup, slot, cardId) })
                  setSlot(null)
                }}
              />
              <button type="button" className="btn btn-ghost min-h-11" onClick={() => setSlot(null)}>Back to the team</button>
            </div>
          )
        : (
            <div className="flex flex-col gap-3">
              <span className="text-sm text-muted">{`${LADDER_RULE[ladder]} Your league line-up is untouched.`}</span>
              <SavedSides
                game={game}
                initial={{ mixed: 'Mixed', nations: 'Nations', clubs: 'Clubs' }[ladder]}
                busy={save.isPending}
                canSave={odds !== null}
                onLoad={(formation, lineup) => setDraft({ formation, lineup })}
                onSave={name => save.mutate(name, {
                  onError: error => toast.push(formatError(error), 'error'),
                  onSuccess: () => toast.push(`${name} saved.`, 'success'),
                })}
              />
              <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Formation">
                {FORMATION_IDS.map(id => (
                  <button key={id} type="button" role="radio" aria-checked={draft.formation === id} className={`btn btn-sm min-h-11 ${draft.formation === id ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setDraft({ ...draft, formation: id })}>
                    {FORMATIONS[id].name}
                  </button>
                ))}
              </div>
              <LineupPitch formation={draft.formation} lineup={draft.lineup} byId={byId} score={score} kit={kit} onSlot={setSlot} />
              {problems.length > 0
                ? <ul className="flex flex-col gap-0.5 text-sm text-warning" aria-label="Rule problems">{problems.map(problem => <li key={problem}>{problem}</li>)}</ul>
                : odds
                  ? <span className="text-sm text-success">{`Meets the rule · win ${formatPercent(odds.odds.win)}`}</span>
                  : <span className="text-sm text-warning">Fill all five places.</span>}
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="btn btn-ghost min-h-12" onClick={() => setDraft({ ...draft, lineup: gauntletAutoPick(draft.formation, ctx, ladder) })}>Auto pick</button>
                <button type="button" className="btn btn-primary min-h-12" disabled={odds === null} onClick={() => onUse(draft)}>Use this team</button>
              </div>
            </div>
          )}
    </BottomSheet>
  )
}
