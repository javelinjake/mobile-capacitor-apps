import { useState } from 'react'
import { Link } from 'react-router'
import { useJob } from '@/hooks/useJob'
import { useSport } from '@/hooks/useSport'
import { useCreatePerson, useImportWikidata, useWikidataSearch } from './queries'

/** Looks someone up on Wikidata and brings them in with their career. */
function FromWikidata({ initial }: { initial: string }) {
  const sport = useSport()
  const [text, setText] = useState(initial)
  const [query, setQuery] = useState(initial)
  const found = useWikidataSearch(query)
  const add = useImportWikidata()
  const job = useJob()
  const running = job.data?.status === 'running'
  return (
    <div className="flex flex-col gap-3">
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          setQuery(text.trim())
        }}
      >
        <label htmlFor="wikidata-q" className="sr-only">Name to look up</label>
        <input id="wikidata-q" className="input input-sm flex-1" autoFocus placeholder="A name..." value={text} onChange={event => setText(event.target.value)} />
        <button type="submit" className="btn btn-sm" disabled={text.trim().length < 2}>Look up</button>
      </form>
      <p className="text-xs text-base-content/60">{`Wikidata asks to be called slowly, so a look-up takes a few seconds. Adding someone brings the ${sport.career} the pipeline knows, then joins them in and rebuilds the questions.`}</p>
      {found.isFetching ? <p className="text-sm" role="status">Asking Wikidata...</p> : null}
      {found.isError ? <p role="alert" className="text-sm text-error">{found.error.message}</p> : null}
      {found.data && !found.isFetching
        ? found.data.length === 0
          ? <p className="text-sm text-base-content/60">Wikidata has nobody by that name.</p>
          : (
              <ul className="flex flex-col gap-1">
                {found.data.map(hit => (
                  <li key={hit.id} className="flex items-center gap-3 rounded-field border border-base-300 px-3 py-2">
                    <div className="min-w-0 flex-1">
                      <div className="font-medium">
                        {hit.label}
                        <a className="link link-hover ml-2 text-xs text-base-content/60" href={`https://www.wikidata.org/wiki/${hit.id}`} target="_blank" rel="noreferrer">{hit.id}</a>
                      </div>
                      <div className="truncate text-sm text-base-content/60">{hit.description ?? 'No description'}</div>
                    </div>
                    {hit.known
                      ? <Link to={`/people/${encodeURIComponent(hit.known.id)}`} className="btn btn-ghost btn-xs">Already here</Link>
                      : <button type="button" className="btn btn-primary btn-xs" disabled={running || add.isPending} onClick={() => add.mutate([hit.id])}>Add</button>}
                  </li>
                ))}
              </ul>
            )
        : null}
    </div>
  )
}

/** Someone no source has: a name, a role and a fame figure. */
function ByHand({ onCreated }: { onCreated: (id: string) => void }) {
  const create = useCreatePerson()
  const [name, setName] = useState('')
  const sport = useSport()
  const [chosen, setRole] = useState('')
  const role = chosen || sport.roles[0]?.id || ''
  const [fame, setFame] = useState('40')
  const [birth, setBirth] = useState('')
  const fameValue = Number(fame)
  const ready = name.trim().length >= 2 && Number.isInteger(fameValue) && fameValue >= 1 && fameValue <= 100
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        if (ready)
          create.mutate({ name, role, fame: fameValue, birthDate: birth || undefined }, { onSuccess: ({ id }) => onCreated(id) })
      }}
    >
      <div className="grid gap-3 md:grid-cols-4">
        <div className="flex flex-col gap-1 md:col-span-2">
          <label htmlFor="new-name" className="text-xs text-base-content/60">Name</label>
          <input id="new-name" className="input input-sm w-full" value={name} onChange={event => setName(event.target.value)} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="new-role" className="text-xs text-base-content/60">Role</label>
          <select id="new-role" className="select select-sm w-full" value={role} onChange={event => setRole(event.target.value)}>
            {sport.roles.map(r => <option key={r.id} value={r.id}>{r.singular}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="new-fame" className="text-xs text-base-content/60">Fame, 1 to 100</label>
          <input id="new-fame" className="input input-sm w-full" inputMode="numeric" value={fame} onChange={event => setFame(event.target.value)} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="new-born" className="text-xs text-base-content/60">Born (optional)</label>
          <input id="new-born" type="date" className="input input-sm w-full" value={birth} onChange={event => setBirth(event.target.value)} />
        </div>
      </div>
      <p className="text-xs text-base-content/60">Fame: 90+ everyone knows them, 70 most fans would, 40 only the keenest fans, 20 hardly anyone.</p>
      {create.isError ? <div role="alert" className="alert alert-error text-sm">{create.error.message}</div> : null}
      <div><button type="submit" className="btn btn-primary btn-sm" disabled={!ready || create.isPending}>Add them</button></div>
    </form>
  )
}

/** `initial` is a name to look up straight away, such as one a list could not match. */
export function AddPerson({ onCreated, initial = '' }: { onCreated: (id: string) => void, initial?: string }) {
  const sport = useSport()
  const [how, setHow] = useState<'wikidata' | 'hand'>('wikidata')
  // A sport with no outside source of people adds them by hand only.
  if (!sport.lookup)
    return <div className="flex max-w-3xl flex-col gap-4"><ByHand onCreated={onCreated} /></div>
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <div role="tablist" className="tabs tabs-box tabs-sm self-start">
        <button type="button" role="tab" aria-selected={how === 'wikidata'} className={`tab ${how === 'wikidata' ? 'tab-active' : ''}`} onClick={() => setHow('wikidata')}>Look up on Wikidata</button>
        <button type="button" role="tab" aria-selected={how === 'hand'} className={`tab ${how === 'hand' ? 'tab-active' : ''}`} onClick={() => setHow('hand')}>By hand</button>
      </div>
      {how === 'wikidata' ? <FromWikidata initial={initial} /> : <ByHand onCreated={onCreated} />}
    </div>
  )
}
