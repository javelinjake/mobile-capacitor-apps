import { EmptyState, ErrorState, LoadingState } from '@ld/ui'
import { Link } from 'react-router'
import { useSport } from '@/hooks/useSport'
import { careerLine } from '@/lib/career'
import { statusTone, when } from '@/lib/format'
import { PersonForm } from './PersonForm'
import { useEditPerson, usePerson } from './queries'

/** One person: what the data says, what the game uses, and the questions they answer. */
export function PersonEditor({ id }: { id: string }) {
  const person = usePerson(id)
  const edit = useEditPerson(id)
  const sport = useSport()
  if (person.isPending)
    return <LoadingState message="Opening..." inline />
  if (person.isError)
    return person.error.message.startsWith('There is nobody') ? <EmptyState title="Nobody with that id" /> : <ErrorState title="Could not open them" body={person.error.message} />
  const p = person.data
  // The form starts again whenever what it shows changes underneath it (a save, an undo).
  const version = [p.name, p.aliases.join('|'), p.fameOverride, p.birthDate, p.role].join('~')
  return (
    <article className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-bold">{p.name}</h1>
          {p.inGame ? <span className="badge badge-info">in the game</span> : null}
          {p.manual ? <span className="badge badge-outline">added by hand</span> : null}
          <span className="ml-auto font-mono text-xs text-base-content/40">{p.id}</span>
        </div>
        {p.inGame ? <p className="text-sm text-base-content/70">One of the game's own people: on export the game keeps its own name and fame for them.</p> : null}
      </div>

      <PersonForm key={`${p.id}-${version}`} person={p} busy={edit.isPending} onSave={patch => edit.mutate(patch)} />

      <section className="flex flex-col gap-1">
        <h2 className="font-semibold">Career</h2>
        <p className="text-sm">{p.career.length > 0 ? careerLine(p.career, 30) : <span className="text-base-content/60">{sport.noCareer}</span>}</p>
        <div className="flex flex-wrap gap-1">
          {p.sources.map(s => s.url
            ? <a key={`${s.source}:${s.externalId}`} href={s.url} target="_blank" rel="noreferrer" className="badge badge-ghost badge-sm link-hover">{`${s.source} ${s.externalId}`}</a>
            : <span key={`${s.source}:${s.externalId}`} className="badge badge-ghost badge-sm">{`${s.source} ${s.externalId}`}</span>)}
        </div>
      </section>

      <section className="flex flex-col gap-1">
        <h2 className="font-semibold">{`Answers ${p.questions.length} question${p.questions.length === 1 ? '' : 's'}`}</h2>
        <ul className="flex flex-col gap-1 text-sm">
          {p.questions.map(q => (
            <li key={q.id} className="flex items-center gap-2">
              <span className={`badge badge-xs ${statusTone(q.status)}`}>{q.status}</span>
              <Link to={`/questions/${encodeURIComponent(q.id)}`} className="link link-hover">{q.prompt}</Link>
            </li>
          ))}
        </ul>
      </section>

      {p.history.length > 0
        ? (
            <details className="rounded-box border border-base-300 px-3 py-2 text-sm">
              <summary className="cursor-pointer">{`History (${p.history.length})`}</summary>
              <ul className="mt-2 flex flex-col gap-1">
                {p.history.map(h => (
                  <li key={h.id} className={`flex gap-3 ${h.undone ? 'opacity-45' : ''}`}>
                    <span className="w-28 shrink-0 text-base-content/60">{when(h.at)}</span>
                    <span>{h.summary}</span>
                  </li>
                ))}
              </ul>
            </details>
          )
        : null}
    </article>
  )
}
