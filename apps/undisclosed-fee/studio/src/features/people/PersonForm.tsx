import type { PersonPatch } from './queries'
import type { PersonView } from '@/lib/api'
import { useState } from 'react'
import { useSport } from '@/hooks/useSport'

/** Name, aliases, fame, birth date and role, saved together. Only what changed is sent. */
export function PersonForm({ person, busy, onSave }: { person: PersonView, busy: boolean, onSave: (patch: PersonPatch) => void }) {
  const [name, setName] = useState(person.name)
  const [aliases, setAliases] = useState(person.aliases)
  const [alias, setAlias] = useState('')
  const [fame, setFame] = useState(person.fameOverride === null ? '' : String(person.fameOverride))
  const [birth, setBirth] = useState(person.birthDate ?? '')
  const [role, setRole] = useState(person.role ?? '')
  const sport = useSport()

  const patch: PersonPatch = {}
  if (name.trim() !== person.name)
    patch.name = name
  if (aliases.join('|') !== person.aliases.join('|'))
    patch.aliases = aliases
  const fameValue = fame.trim() === '' ? null : Number(fame)
  if (fameValue !== person.fameOverride)
    patch.fameOverride = fameValue
  if ((birth || null) !== person.birthDate)
    patch.birthDate = birth || null
  if ((role || null) !== person.role)
    patch.role = role || null
  const dirty = Object.keys(patch).length > 0
  const fameOk = fameValue === null || (Number.isInteger(fameValue) && fameValue >= 1 && fameValue <= 100)

  const addAlias = () => {
    const clean = alias.replace(/\s+/g, ' ').trim()
    if (clean.length >= 2 && !aliases.includes(clean))
      setAliases([...aliases, clean])
    setAlias('')
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (dirty && fameOk)
          onSave(patch)
      }}
    >
      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label htmlFor="person-name" className="text-xs text-base-content/60">Name</label>
          <input id="person-name" className="input input-sm w-full" value={name} onChange={event => setName(event.target.value)} />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="flex flex-col gap-1">
            <label htmlFor="person-fame" className="text-xs text-base-content/60">Fame (set by hand)</label>
            <input id="person-fame" className={`input input-sm w-full ${fameOk ? '' : 'input-error'}`} inputMode="numeric" placeholder={person.fameFromData === null ? 'none' : String(person.fameFromData)} value={fame} onChange={event => setFame(event.target.value)} />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="person-born" className="text-xs text-base-content/60">Born</label>
            <input id="person-born" type="date" className="input input-sm w-full" value={birth} onChange={event => setBirth(event.target.value)} />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="person-role" className="text-xs text-base-content/60">Role</label>
            <select id="person-role" className="select select-sm w-full" value={role} onChange={event => setRole(event.target.value)}>
              <option value="">from the data</option>
              {sport.roles.map(r => <option key={r.id} value={r.id}>{r.singular}</option>)}
            </select>
          </div>
        </div>
      </div>
      <p className="-mt-2 text-xs text-base-content/60">
        {`Fame from the data: ${person.fameFromData ?? 'none'}${person.fameSource ? ` (${person.fameSource})` : ''}. Leave "set by hand" empty to use it.`}
      </p>
      <div className="flex flex-col gap-1">
        <span id="aliases-label" className="text-xs text-base-content/60">Other names players might type</span>
        <div className="flex flex-wrap items-center gap-1.5" aria-labelledby="aliases-label">
          {aliases.map(a => (
            <span key={a} className="badge gap-1">
              {a}
              <button type="button" className="cursor-pointer opacity-70 hover:opacity-100" aria-label={`Remove ${a}`} onClick={() => setAliases(aliases.filter(x => x !== a))}>×</button>
            </span>
          ))}
          <input
            className="input input-xs w-48"
            aria-label="Add another name"
            placeholder="Add another name, Enter"
            value={alias}
            onChange={event => setAlias(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                addAlias()
              }
            }}
          />
        </div>
        {person.droppedAliases.length > 0 ? <p className="text-xs text-base-content/50">{`Taken out, and kept out: ${person.droppedAliases.join(', ')}`}</p> : null}
      </div>
      <div className="flex items-center gap-2">
        <button type="submit" className="btn btn-primary btn-sm" disabled={!dirty || !fameOk || busy}>Save changes</button>
        {dirty ? <span className="text-sm text-warning">Not saved yet.</span> : null}
      </div>
    </form>
  )
}
