import type { ReactNode } from 'react'
import type { Summary } from '@/lib/api'
import { ErrorState, LoadingState } from '@ld/ui'
import { Link } from 'react-router'
import { useJob, useStartJob } from '@/hooks/useJob'
import { useSport } from '@/hooks/useSport'
import { statusTone, when } from '@/lib/format'
import { useSummary } from './queries'

const ORDER = ['flagged', 'draft', 'approved', 'scheduled', 'used', 'rejected', 'retired']

function Tile({ label, value, to, children, tone = '' }: { label: string, value: ReactNode, to?: string, children?: ReactNode, tone?: string }) {
  const body = (
    <>
      <div className="text-xs font-semibold uppercase tracking-wide text-base-content/60">{label}</div>
      <div className={`mt-1 text-3xl font-bold tabular-nums ${tone}`}>{value}</div>
      {children ? <div className="mt-1 text-sm text-base-content/70">{children}</div> : null}
    </>
  )
  return to
    ? <Link to={to} className="block rounded-box border border-base-300 bg-base-100 p-4 hover:border-primary">{body}</Link>
    : <div className="rounded-box border border-base-300 bg-base-100 p-4">{body}</div>
}

/** The single most useful thing to do next. */
function nextStep(s: Summary): { text: string, to: string } | null {
  if (s.waiting > 0)
    return { text: `Review ${s.waiting} flagged question${s.waiting === 1 ? '' : 's'}`, to: '/questions?status=flagged&decided=no' }
  if (s.duplicates > 0)
    return { text: `Sort out ${s.duplicates} possible duplicate${s.duplicates === 1 ? '' : 's'}`, to: '/duplicates' }
  if (s.lists.unchecked > 0)
    return { text: `Check ${s.lists.unchecked} list${s.lists.unchecked === 1 ? '' : 's'}`, to: '/lists' }
  return null
}

export function Dashboard() {
  const summary = useSummary()
  const job = useJob()
  const sport = useSport()
  const start = useStartJob()
  if (summary.isPending)
    return <LoadingState message="Reading the pipeline..." inline />
  if (summary.isError)
    return <ErrorState title="Could not read the pipeline" body={summary.error.message} />
  const s = summary.data
  const next = nextStep(s)
  const total = Object.values(s.questions).reduce((a, b) => a + b, 0)
  return (
    <div className="flex flex-col gap-6">
      {next
        ? (
            <Link to={next.to} className="flex items-center justify-between rounded-box bg-primary px-5 py-4 text-primary-content">
              <span className="text-lg font-bold">{next.text}</span>
              <span aria-hidden="true" className="text-xl">→</span>
            </Link>
          )
        : <div className="rounded-box border border-success/50 px-5 py-4 text-success">Nothing is waiting for you.</div>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Waiting for you" value={s.waiting} to="/questions?status=flagged&decided=no" tone={s.waiting > 0 ? 'text-warning' : ''}>flagged, not yet decided</Tile>
        <Tile label="Possible duplicates" value={s.duplicates} to="/duplicates" tone={s.duplicates > 0 ? 'text-warning' : ''}>records that might be someone already known</Tile>
        <Tile label="Unchecked lists" value={`${s.lists.unchecked} of ${s.lists.total}`} to="/lists" tone={s.lists.unchecked > 0 ? 'text-warning' : ''}>not yet checked against their source</Tile>
        <Tile label="Matchdays" value={s.matchdays.total} to="/matchdays">{s.matchdays.last ? `${s.matchdays.first} to ${s.matchdays.last}` : 'none scheduled'}</Tile>
      </div>

      <section className="rounded-box border border-base-300 bg-base-100 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">
            {total}
            {' '}
            questions
          </h2>
          <span className="text-sm text-base-content/60">
            {s.spare}
            {' '}
            approved and not yet on a matchday
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {ORDER.filter(status => s.questions[status]).map(status => (
            <Link key={status} to={`/questions?status=${status}`} className={`badge badge-lg gap-2 ${statusTone(status)}`}>
              {status}
              <span className="font-bold tabular-nums">{s.questions[status]}</span>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-3 lg:grid-cols-2">
        <section className="rounded-box border border-base-300 bg-base-100 p-4">
          <h2 className="font-semibold">Rebuild questions</h2>
          <p className="mt-1 text-sm text-base-content/70">
            Makes questions again from the data: new answers, shares and checks. Questions you have decided or edited are left as you left them.
            {s.lastRun ? ` Last step: ${s.lastRun.step}, ${s.lastRun.status}, ${when(s.lastRun.finishedAt)}.` : ''}
          </p>
          <button type="button" className="btn btn-sm mt-3" disabled={job.data?.status === 'running' || start.isPending} onClick={() => start.mutate('questions')}>
            Rebuild questions
          </button>
          {sport.jobs.map(own => (
            <div key={own.id}>
              <p className="mt-3 text-sm text-base-content/70">{own.about}</p>
              <button type="button" className="btn btn-outline btn-sm mt-2" disabled={job.data?.status === 'running' || start.isPending} onClick={() => start.mutate(own.id)}>
                {own.label}
              </button>
            </div>
          ))}
        </section>
        <section className="rounded-box border border-base-300 bg-base-100 p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Recent changes</h2>
            <Link to="/history" className="link link-hover text-sm">All</Link>
          </div>
          {s.recent.length === 0
            ? <p className="mt-2 text-sm text-base-content/60">None yet.</p>
            : (
                <ul className="mt-2 flex flex-col gap-1 text-sm">
                  {s.recent.slice(0, 6).map(entry => (
                    <li key={entry.id} className={`flex gap-2 ${entry.undone ? 'opacity-45' : ''}`}>
                      <span className="shrink-0 text-base-content/60">{when(entry.at)}</span>
                      <span className="truncate">
                        <span className="text-base-content/60">{`${entry.target}: `}</span>
                        {entry.summary}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
        </section>
      </div>
    </div>
  )
}
