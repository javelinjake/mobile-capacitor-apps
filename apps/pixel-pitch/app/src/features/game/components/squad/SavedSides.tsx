import type { FormationId, GameResponse } from '@ld/pixel-pitch-core'
import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'
import { currentScore } from '../../lib/club'
import { useCatalogue, useGameConfig } from '../../queries/use-game'

export function SavedSides({ game, busy, onSave, onLoad, initial = 'First team', canSave }: {
  game: GameResponse
  initial?: string
  canSave?: boolean
  busy: boolean
  onSave: (name: string) => void
  onLoad: (formation: FormationId, ids: Array<string | null>) => void
}) {
  const [confirm, setConfirm] = useState(false)
  const config = useGameConfig()
  const { lookup } = useCatalogue()
  const [name, select] = useState(initial)
  const { state } = game.club
  const side = state.savedSides?.[name]
  const ids = side?.players.map(id => game.cards.find(card => card.playerId === id)?.id ?? null) ?? []
  const missing = ids.includes(null)
  const preview = side && currentScore({ ...game, club: { ...game.club, state: { ...state, formation: side.formation, lineup: ids } } }, lookup, config)
  return (
    <details className="rounded-box border border-base-300 p-3">
      <summary className="flex min-h-12 cursor-pointer items-center justify-between font-bold">Saved line-ups ▾</summary>
      <div className="flex flex-col gap-3">
        <select className="select h-12 w-full" aria-label="Saved side" value={name} onChange={event => select(event.target.value)}>
          {['First team', 'Mixed', 'Nations', 'Clubs', 'Custom'].map(slot => <option key={slot}>{slot}</option>)}
        </select>
        {side
          ? (
              <>
                <p>
                  {side.formation}
                  {' '}
                  ·
                  {' '}
                  {side.players.map((id, index) => `${lookup(id)?.name ?? id}${ids[index] ? '' : ' (missing)'}`).join(' · ')}
                </p>
                {preview && (
                  <div className="text-sm">
                    <p>{`Rating ${preview.overall} · Chemistry ${preview.pips}/${preview.maxPips}`}</p>
                    <p>{`Active skills · ${preview.skills.map(skill => config.skills.defs[skill.id].name).join(', ') || 'None'}`}</p>
                  </div>
                )}
                {missing && <p>Missing players leave empty places. Choose replacements on the pitch before playing.</p>}
                <button type="button" className="btn btn-primary min-h-12" disabled={busy} onClick={() => onLoad(side.formation, ids)}>Use this line-up</button>
              </>
            )
          : <p>Save the five on the pitch here. You can switch back to them later.</p>}
        <button type="button" className="btn btn-outline min-h-12" disabled={busy || !(canSave ?? !state.lineup.includes(null))} onClick={() => side ? setConfirm(true) : onSave(name)}>
          {side ? 'Replace with current five' : 'Save current five'}
        </button>
        <ConfirmDialog
          open={confirm}
          title={`Replace ${name}?`}
          body="This replaces the saved formation and five players. Your current team stays on the pitch."
          confirmLabel="Replace line-up"
          onCancel={() => setConfirm(false)}
          onConfirm={() => {
            setConfirm(false)
            onSave(name)
          }}
        />
      </div>
    </details>
  )
}
