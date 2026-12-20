import type { ProgrammeDraft } from '@/lib/workout/programme'
import { AppBar, ScreenContent } from '@ld/mobile-ui'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { SaveError } from '@/features/workout/SaveError'
import { blankDraft, draftFromHistory, draftFromSaved } from '@/lib/workout/drafts'
import { upNext, weekdayShort } from '@/lib/workout/programme'

function dateLabel(time: number) {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(time)
}

export function ProgrammesPage() {
  const { library, commit, saving, stale, latest } = useWorkout()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [saved, setSaved] = useState(library.saved[0]?.id ?? '')
  const [session, setSession] = useState(library.history.at(-1)?.id ?? '')
  const busy = saving || stale

  async function create(draft: ProgrammeDraft) {
    const named = { ...draft, name: name.trim() || draft.name }
    if (await commit({ kind: 'programme-create', draft: named }, library.revision)) {
      const created = latest().library.programmes.at(-1)
      if (created)
        navigate(`/programmes/${created.id}`)
    }
  }

  function fromSaved() {
    const t = library.saved.find(s => s.id === saved)
    if (t)
      void create(draftFromSaved(t))
  }

  function fromSession() {
    const w = library.history.find(h => h.id === session)
    if (w)
      void create(draftFromHistory(w, name.trim() || 'My programme'))
  }

  return (
    <>
      <AppBar title="Programmes" onHome={() => navigate('/')} />
      <ScreenContent>
        <h1 className="headline">
          Train to a plan.
          {' '}
          <span>Weights worked out for you.</span>
        </h1>
        <SaveError />
        <section className="drawing-frame border border-base-300 bg-base-100" aria-label="Your programmes">
          <div className="title-strip measure">
            <h2>Your programmes</h2>
            <span>{library.programmes.length}</span>
          </div>
          {library.programmes.map((p) => {
            const next = upNext(p)
            return (
              <Link key={p.id} to={`/programmes/${p.id}`} className="block border-b border-dashed border-base-300 p-4 last:border-b-0">
                <span className="measure block">
                  {[library.activeProgrammeId === p.id ? 'On Today' : null, p.origin === 'library' ? 'From the library' : 'Your own', `${p.days.length} ${p.days.length === 1 ? 'day' : 'days'}`, p.weekdays.length ? p.weekdays.map(d => weekdayShort[d]).join(' ') : null].filter(Boolean).join(' · ')}
                </span>
                <strong className="text-xl">{p.name}</strong>
                <span className="block text-sm">{p.paused ? 'Paused' : next ? `Up next: ${next.name}` : ''}</span>
              </Link>
            )
          })}
          {!library.programmes.length && <p className="p-4">No programme yet. Build one below, or start from the library.</p>}
        </section>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <Link className="btn btn-outline bg-base-100" to="/library">Programme library</Link>
          <Link className="btn btn-outline bg-base-100" to="/finder">Find a workout</Link>
        </div>

        <section className="drawing-frame mt-6 border border-base-300 bg-base-100 p-4" aria-labelledby="new-heading">
          <h2 id="new-heading" className="text-xl font-bold">Build a programme</h2>
          <p className="mt-1 text-sm">Pick exercises; each starts at 3 sets of 8–10 and the app suggests the weights. No weights to type.</p>
          <label className="measure mt-3 block">
            Name
            <input className="input mt-1 w-full" value={name} maxLength={120} placeholder="My programme" onChange={e => setName(e.target.value)} />
          </label>
          <button type="button" className="btn btn-outline mt-3 w-full" disabled={busy} onClick={() => void create(blankDraft())}>Start from blank</button>
          {library.saved.length > 0 && (
            <div className="mt-4">
              <label className="measure block">
                From a saved workout
                <select className="select mt-1 w-full" value={saved} onChange={e => setSaved(e.target.value)}>
                  {library.saved.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </label>
              <button
                type="button"
                className="btn btn-outline mt-2 w-full"
                disabled={busy || !saved}
                onClick={fromSaved}
              >
                Use saved workout
              </button>
            </div>
          )}
          {library.history.length > 0 && (
            <div className="mt-4">
              <label className="measure block">
                From a past session
                <select className="select mt-1 w-full" value={session} onChange={e => setSession(e.target.value)}>
                  {[...library.history].reverse().map(w => <option key={w.id} value={w.id}>{`${dateLabel(w.startedAt)} · ${w.moves.map(m => m.exercise.name).join(', ')}`.slice(0, 80)}</option>)}
                </select>
              </label>
              <button
                type="button"
                className="btn btn-outline mt-2 w-full"
                disabled={busy || !session}
                onClick={fromSession}
              >
                Use this session
              </button>
            </div>
          )}
        </section>
      </ScreenContent>
    </>
  )
}
