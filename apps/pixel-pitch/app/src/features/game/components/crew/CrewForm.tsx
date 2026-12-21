import type { CrewJoinMode } from '@ld/pixel-pitch-core'
import { CREW_JOIN_MODES } from '@ld/pixel-pitch-core'
import { useState } from 'react'
import { JOIN_MODE_HINT, JOIN_MODE_LABEL } from '../../lib/crew-words'
import { useGameConfig } from '../../queries/use-game'

export interface CrewFormValues {
  name: string
  motto: string
  joinMode: CrewJoinMode
}

/**
 * A crew's name, motto and how it takes new members: making a crew, or the leader editing one. The crew wears the
 * club's crest and kit to begin with. The server checks the name; its answer shows under the form.
 */
export function CrewForm({ initial, submitLabel, busy, onSubmit }: { initial?: CrewFormValues, submitLabel: string, busy: boolean, onSubmit: (values: CrewFormValues) => void }) {
  const { crews } = useGameConfig()
  const [name, setName] = useState(initial?.name ?? '')
  const [motto, setMotto] = useState(initial?.motto ?? '')
  const [joinMode, setJoinMode] = useState<CrewJoinMode>(initial?.joinMode ?? 'open')
  const tooShort = name.trim().length < crews.nameMin

  return (
    <form
      className="flex flex-col gap-3 pb-2"
      onSubmit={(event) => {
        event.preventDefault()
        if (!tooShort)
          onSubmit({ name, motto, joinMode })
      }}
    >
      <label className="flex flex-col gap-1">
        <span className="pp-label">Crew name</span>
        <input className="input w-full" aria-label="Crew name" value={name} maxLength={crews.nameMax} autoComplete="off" onChange={event => setName(event.target.value)} />
        <span className="text-sm text-muted">{`${crews.nameMin} to ${crews.nameMax} characters: letters, numbers, spaces and . ' & -`}</span>
      </label>
      <label className="flex flex-col gap-1">
        <span className="pp-label">Motto (optional)</span>
        <input className="input w-full" aria-label="Motto" value={motto} maxLength={crews.mottoMax} autoComplete="off" onChange={event => setMotto(event.target.value)} />
      </label>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="pp-label pb-1">Who can join</legend>
        <div role="radiogroup" aria-label="Who can join" className="grid grid-cols-3 gap-1.5">
          {CREW_JOIN_MODES.map(mode => (
            <button
              key={mode}
              type="button"
              role="radio"
              aria-checked={joinMode === mode}
              className={`min-h-11 px-2 text-sm font-semibold ${joinMode === mode ? 'bg-raised text-primary shadow-[inset_0_0_0_3px_var(--color-primary)]' : 'bg-base-100 shadow-[inset_0_0_0_2px_var(--color-slate)]'}`}
              onClick={() => setJoinMode(mode)}
            >
              {JOIN_MODE_LABEL[mode]}
            </button>
          ))}
        </div>
        <span className="text-sm text-muted">{JOIN_MODE_HINT[joinMode]}</span>
      </fieldset>
      <button type="submit" className="btn btn-primary min-h-12" disabled={busy || tooShort}>{submitLabel}</button>
    </form>
  )
}
