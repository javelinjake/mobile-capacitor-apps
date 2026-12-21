import type { Check } from '@/lib/api'
import { ErrorState, LoadingState, useToast } from '@ld/ui'
import { Link } from 'react-router'
import { useExport, usePreflight } from './queries'

const MARK: Record<Check['status'], { sign: string, tone: string, said: string }> = {
  ok: { sign: '✓', tone: 'text-success', said: 'Fine' },
  warn: { sign: '!', tone: 'text-warning', said: 'Worth a look' },
  stop: { sign: '✕', tone: 'text-error', said: 'Stops the export' },
}

function Command({ command }: { command: string }) {
  const { push } = useToast()
  return (
    <div className="flex items-center gap-2 rounded-field bg-base-200 p-2">
      <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-sm">{command}</code>
      <button
        type="button"
        className="btn btn-ghost btn-xs"
        onClick={() => void navigator.clipboard.writeText(command).then(() => push('Copied.', 'success'), () => push('Could not copy: select it instead.', 'error'))}
      >
        Copy
      </button>
    </div>
  )
}

/** A checklist of what is risky, then writing the files the game imports. Nothing here touches a game database. */
export function ExportPanel() {
  const preflight = usePreflight()
  const write = useExport()
  if (preflight.isPending)
    return <LoadingState message="Building the export to check it..." inline />
  if (preflight.isError)
    return <ErrorState title="Could not check the export" body={preflight.error.message} />
  const p = preflight.data
  const stopped = p.checks.some(c => c.status === 'stop')
  return (
    <div className="flex max-w-4xl flex-col gap-5">
      <ul className="flex flex-col divide-y divide-base-300 rounded-box border border-base-300 bg-base-100">
        {p.checks.map(check => (
          <li key={check.id} className="flex items-start gap-3 p-3">
            <span aria-label={MARK[check.status].said} className={`mt-0.5 w-4 text-center font-bold ${MARK[check.status].tone}`}>{MARK[check.status].sign}</span>
            <div className="min-w-0 flex-1">
              <div className="font-medium">{check.label}</div>
              <div className="text-sm text-base-content/70">{check.detail}</div>
            </div>
            {check.to && check.status !== 'ok' ? <Link to={check.to} className="btn btn-ghost btn-xs">Go there</Link> : null}
          </li>
        ))}
      </ul>

      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">What will be written</h2>
        <p className="text-sm">{`${p.counts.questions} questions, ${p.counts.people} people and ${p.counts.matchdays} matchdays, to ${p.out}`}</p>
        {p.notes.length > 0 ? <ul className="list-disc pl-5 text-sm text-base-content/70">{p.notes.map(n => <li key={n}>{n}</li>)}</ul> : null}
        <div className="flex gap-2">
          <button type="button" className="btn btn-primary btn-sm" disabled={stopped || write.isPending} onClick={() => write.mutate()}>
            {write.isPending ? 'Writing...' : 'Write the files'}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" disabled={preflight.isFetching} onClick={() => void preflight.refetch()}>Check again</button>
        </div>
      </section>

      {write.data
        ? (
            <section className="flex flex-col gap-2 rounded-box border border-success/50 p-4">
              <h2 className="font-semibold text-success">Written</h2>
              <ul className="font-mono text-xs">{write.data.files.map(f => <li key={f}>{f}</li>)}</ul>
              <p className="text-sm">To load them into a game, run this from the repository's root. Try it on your local database first.</p>
              <Command command={write.data.command} />
            </section>
          )
        : (
            <section className="flex flex-col gap-2">
              <h2 className="font-semibold">Then, to import</h2>
              <p className="text-sm text-base-content/70">Studio only writes files. You run the import yourself, from the repository's root:</p>
              <Command command={p.command} />
            </section>
          )}
    </div>
  )
}
