import { useState } from 'react'
import { useJob } from '@/hooks/useJob'
import { when } from '@/lib/format'

/** What is running in the background, its latest line, and the whole log on request. */
export function JobBar() {
  const { data: job } = useJob()
  const [open, setOpen] = useState(false)
  if (!job)
    return <span className="text-sm text-base-content/50">Nothing running.</span>
  const running = job.status === 'running'
  const last = job.lines.at(-1)
  return (
    <div className="flex min-w-0 items-center gap-2 text-sm">
      {running
        ? <span className="loading loading-spinner loading-xs text-primary" aria-hidden="true" />
        : <span className={`badge badge-xs ${job.status === 'done' ? 'badge-success' : 'badge-error'}`} aria-hidden="true" />}
      <span className="font-medium">{job.label}</span>
      <span className="truncate text-base-content/60" aria-live="polite">
        {running ? last ?? 'Starting...' : job.status === 'done' ? `finished ${when(job.finishedAt)}` : `failed: ${job.error}`}
      </span>
      <button type="button" className="btn btn-ghost btn-xs" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide log' : 'Log'}</button>
      {open
        ? (
            <pre className="fixed top-12 right-5 left-56 z-30 max-h-[60vh] overflow-auto rounded-box border border-base-300 bg-base-200 p-3 font-mono text-xs leading-relaxed shadow-xl">
              {job.lines.slice(-400).join('\n') || 'No output yet.'}
            </pre>
          )
        : null}
    </div>
  )
}
