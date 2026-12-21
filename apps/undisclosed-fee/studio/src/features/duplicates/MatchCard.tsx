import type { Decision } from './queries'
import type { MatchGroup, Namesake } from '@/lib/api'
import { Link } from 'react-router'
import { useSport } from '@/hooks/useSport'
import { careerLine } from '@/lib/career'

const STATUS: Record<Namesake['status'], { label: string, tone: string }> = {
  pending: { label: 'undecided', tone: 'badge-ghost' },
  same: { label: 'the same', tone: 'badge-success' },
  different: { label: 'someone else', tone: 'badge-neutral' },
}

/** What tells two people apart: born, Wikipedia, how widely known, and what they did. */
function Facts({ born, career, children }: { born: string | null, career: MatchGroup['candidate']['career'], children?: React.ReactNode }) {
  const sport = useSport()
  return (
    <div className="flex flex-col gap-0.5 text-sm">
      <div className="flex flex-wrap gap-x-3 text-base-content/70">
        <span>{born ? `born ${born}` : 'birth date unknown'}</span>
        {children}
      </div>
      <div className="text-base-content/90">{career.length > 0 ? careerLine(career) : <span className="text-base-content/50">{sport.noCareer}</span>}</div>
    </div>
  )
}

/**
 * One known person beside every record that might be them. "Same" for one makes the others someone else; "none of
 * these" says they are all someone else. Nothing joins until the next rebuild.
 */
export function MatchCard({ group, active, busy, onDecide }: { group: MatchGroup, active: boolean, busy: boolean, onDecide: (decisions: Decision[]) => void }) {
  const { candidate, namesakes } = group
  const open = namesakes.filter(n => !n.applied)
  const same = (chosen: Namesake) => onDecide(open.map(n => ({ source: n.source, externalId: n.externalId, status: n === chosen ? 'same' : 'different' })))
  const none = () => onDecide(open.map(n => ({ source: n.source, externalId: n.externalId, status: 'different' })))
  return (
    <article
      aria-label={candidate.name}
      data-active={active || undefined}
      className={`grid gap-4 rounded-box border bg-base-100 p-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] ${active ? 'border-primary' : 'border-base-300'}`}
    >
      <div className="flex flex-col gap-2">
        <div className="text-xs font-semibold uppercase tracking-wide text-base-content/60">{candidate.inGame ? 'In the game' : 'Already in the data'}</div>
        <Link to={`/people/${encodeURIComponent(candidate.id)}`} className="link link-hover text-lg font-bold">{candidate.name}</Link>
        <Facts born={candidate.birthDate} career={candidate.career}>
          <span>{candidate.fame === null ? 'no fame' : `fame ${candidate.fame}`}</span>
          {candidate.dataFame !== null && candidate.dataFame !== candidate.fame ? <span>{`(${candidate.dataFame} from Wikipedia)`}</span> : null}
          {candidate.role ? <span>{candidate.role}</span> : null}
        </Facts>
        <div className="flex flex-wrap gap-1">
          {candidate.sources.map(s => s.url
            ? <a key={`${s.source}:${s.externalId}`} href={s.url} target="_blank" rel="noreferrer" className="badge badge-ghost badge-sm link-hover">{`${s.source} ${s.externalId}`}</a>
            : <span key={`${s.source}:${s.externalId}`} className="badge badge-ghost badge-sm">{s.source}</span>)}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <div className="text-xs font-semibold uppercase tracking-wide text-base-content/60">{`Might be the same as (${namesakes.length})`}</div>
        <ul className="flex flex-col gap-2">
          {namesakes.map(n => (
            <li key={`${n.source}:${n.externalId}`} className={`rounded-field border p-3 ${n.status === 'same' ? 'border-success/60' : 'border-base-300'}`}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{n.name}</span>
                {n.inGame ? <span className="badge badge-info badge-sm">the game's</span> : null}
                {n.likely && n.status === 'pending' ? <span className="badge badge-success badge-outline badge-sm">likely the same</span> : null}
                <span className={`badge badge-sm ${STATUS[n.status].tone}`}>{STATUS[n.status].label}</span>
                {n.applied ? <span className="badge badge-sm">joined up</span> : null}
                <span className="ml-auto flex gap-1">
                  {!n.applied && n.status !== 'same'
                    ? <button type="button" className="btn btn-success btn-xs" disabled={busy} onClick={() => same(n)}>Same person</button>
                    : null}
                  {!n.applied && n.status !== 'different'
                    ? <button type="button" className="btn btn-ghost btn-xs" disabled={busy} onClick={() => onDecide([{ source: n.source, externalId: n.externalId, status: 'different' }])}>Someone else</button>
                    : null}
                </span>
              </div>
              <Facts born={n.birthDate} career={n.career}>
                {n.gameFame !== null ? <span className={Math.abs(n.gameFame - (candidate.dataFame ?? n.gameFame)) > 20 ? 'font-semibold text-warning' : ''}>{`game fame ${n.gameFame}`}</span> : null}
                {n.sitelinks !== null ? <span>{`${n.sitelinks} Wikipedias`}</span> : null}
                {n.article ? <a className="link link-hover" href={`https://en.wikipedia.org/wiki/${encodeURIComponent(n.article.replace(/ /g, '_'))}`} target="_blank" rel="noreferrer">Wikipedia</a> : null}
                {n.url ? <a className="link link-hover" href={n.url} target="_blank" rel="noreferrer">{`${n.source} ${n.externalId}`}</a> : <span>{`${n.source} ${n.externalId}`}</span>}
              </Facts>
            </li>
          ))}
        </ul>
        {open.length > 0 && open.some(n => n.status !== 'different')
          ? <button type="button" className="btn btn-ghost btn-sm self-start" disabled={busy} onClick={none}>None of these is them</button>
          : null}
      </div>
    </article>
  )
}
