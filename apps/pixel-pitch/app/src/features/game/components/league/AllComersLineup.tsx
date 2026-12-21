import type { FormationId, GameResponse } from '@ld/pixel-pitch-core'
import { BottomSheet } from '@ld/mobile-ui'
import { albumPower, allComersRule, allComersWeek, FORMATION_IDS, FORMATIONS, playerProblem, ruleAutoPick, rulePlayers, ruleProblems, scoreLineup } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../../api/game-api'
import { kitOf, squadCards } from '../../lib/club'
import { placeIn } from '../../lib/squad'
import { useGameAction } from '../../mutations/use-game-action'
import { useCatalogue, useGameConfig } from '../../queries/use-game'
import { LineupPitch } from '../squad/LineupPitch'
import { SlotPicker } from '../squad/SlotPicker'

const BACK = '/league?tab=cups'
const CUP = '/cup/all-comers'

/**
 * The All-Comers Cup's own line-up: picked from the players who meet the week's rule, checked as it is changed, and
 * saved only when it meets it. The league line-up is untouched.
 */
export function AllComersLineup({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const toast = useToast()
  const navigate = useNavigate()
  const { lookup } = useCatalogue()
  const { state } = game.club
  const cup = state.allComers
  const week = allComersWeek(game.now, config)
  const rule = allComersRule(week, config)
  const [formation, setFormation] = useState<FormationId>(cup?.formation ?? state.formation)
  const [lineup, setLineup] = useState<Array<string | null>>(cup?.lineup ?? [null, null, null, null, null])
  const [slot, setSlot] = useState<number | null>(null)
  const save = useGameAction((input: { formation: FormationId, lineup: Array<string | null> }) => gameApi.setAllComersLineup(input.formation, input.lineup))
  const squad = useMemo(() => squadCards(game, lookup, config), [game, lookup, config])
  const allowed = useMemo(() => squad.filter(entry => playerProblem({ name: entry.player.name, rating: entry.fielded.rating, nation: entry.player.nation, team: entry.player.team, rarity: entry.player.rarity }, rule) === null), [squad, rule])
  const byId = useMemo(() => new Map(squad.map(entry => [entry.card.id, entry])), [squad])
  const bonus = albumPower(state, config)
  const score = scoreLineup(formation, lineup.map(id => (id ? byId.get(id)?.fielded ?? null : null)), config, bonus)
  const problems = ruleProblems(rulePlayers(lineup, game.cards, lookup, config), rule)
  const kit = kitOf(game)
  const place = (at: number, cardId: string | null) => {
    setLineup(placeIn(lineup, at, cardId))
    setSlot(null)
  }

  if (!cup || cup.week !== week) {
    return (
      <section className="flex flex-col gap-3 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Cup line-up">
        <span>Enter this week's All-Comers Cup first.</span>
        <Link to={BACK} className="btn btn-primary min-h-11">Back to the cups</Link>
      </section>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <section className="flex flex-col gap-0.5 bg-raised p-3" aria-label="This week's rule">
        <span className="font-display text-accent">{rule.name}</span>
        <span className="text-sm">{rule.text}</span>
      </section>
      <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Formation">
        {FORMATION_IDS.map(id => (
          <button key={id} type="button" role="radio" aria-checked={formation === id} className={`btn btn-sm min-h-11 ${formation === id ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setFormation(id)}>
            {FORMATIONS[id].name}
          </button>
        ))}
      </div>
      <LineupPitch formation={formation} lineup={lineup} byId={byId} score={score} kit={kit} onSlot={setSlot} />
      {problems.length > 0
        ? <ul className="flex flex-col gap-0.5 text-sm text-warning" aria-label="Rule problems">{problems.map(problem => <li key={problem}>{problem}</li>)}</ul>
        : <span className="text-sm text-success">Meets this week's rule.</span>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn btn-ghost min-h-12" onClick={() => setLineup(ruleAutoPick(formation, game.cards, lookup, rule, config))}>Auto pick</button>
        <button
          type="button"
          className="btn btn-primary min-h-12"
          disabled={problems.length > 0 || save.isPending}
          onClick={() => save.mutate({ formation, lineup }, { onError: error => toast.push(formatError(error), 'error'), onSuccess: () => {
            toast.push('Cup line-up saved.', 'success')
            navigate(CUP)
          } })}
        >
          Save
        </button>
      </div>
      <Link to={CUP} className="btn btn-ghost min-h-11">Back to the cup</Link>

      <BottomSheet open={slot !== null} title={slot !== null ? `Pick a ${FORMATIONS[formation].roles[slot]}` : ''} onClose={() => setSlot(null)}>
        {slot !== null
          ? <SlotPicker formation={formation} lineup={lineup} slot={slot} squad={allowed} byId={byId} bonus={bonus} kit={kit} onPlace={cardId => place(slot, cardId)} />
          : null}
      </BottomSheet>
    </div>
  )
}
