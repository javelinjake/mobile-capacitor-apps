import { ReviewError } from './log'

// Long steps (a rerun, applying duplicate decisions) run one at a time in the background while the screen shows their
// log. The database is one connection, so nothing else may change while one runs.

export interface JobView {
  id: number
  name: string
  label: string
  status: 'running' | 'done' | 'failed'
  /** Log lines from `from` on, so a screen can ask only for what it has not shown. */
  lines: string[]
  /** How many lines there are in all. */
  total: number
  error: string | null
  startedAt: string
  finishedAt: string | null
}

const KEEP = 5000

export class Jobs {
  private job: (Omit<JobView, 'lines' | 'total'> & { lines: string[], dropped: number }) | null = null
  private next = 1

  /** The one running now, if any. */
  get running(): boolean {
    return this.job?.status === 'running'
  }

  /** Where `ctx.log` writes: into the running job, if there is one. */
  log(line: string): void {
    if (!this.running || !this.job)
      return
    this.job.lines.push(line)
    if (this.job.lines.length > KEEP) {
      this.job.lines.shift()
      this.job.dropped++
    }
  }

  /** Starts `work`, refusing while another job runs. Returns at once; the job carries on. */
  start(name: string, label: string, work: () => Promise<unknown>): JobView {
    if (this.running)
      throw new ReviewError(`${this.job!.label} is still running. Wait for it to finish.`, 409)
    const job: NonNullable<Jobs['job']> = { id: this.next++, name, label, status: 'running', lines: [], dropped: 0, error: null, startedAt: new Date().toISOString(), finishedAt: null }
    this.job = job
    void (async () => {
      try {
        await work()
        job.status = 'done'
      }
      catch (error) {
        job.status = 'failed'
        job.error = error instanceof Error ? error.message : String(error)
      }
      finally {
        job.finishedAt = new Date().toISOString()
      }
    })()
    return this.view(0)!
  }

  /** The latest job (running or finished) with its log from line `from`. */
  view(from = 0): JobView | null {
    if (!this.job)
      return null
    const { lines, dropped, ...rest } = this.job
    return { ...rest, lines: lines.slice(Math.max(0, from - dropped)), total: lines.length + dropped }
  }
}
