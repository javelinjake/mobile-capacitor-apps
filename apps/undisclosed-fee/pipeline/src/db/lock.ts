import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import process from 'node:process'

/** Another process has the database open. */
export class LockedError extends Error {}

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  }
  catch (error) {
    // EPERM: it is running, as someone else.
    return (error as NodeJS.ErrnoException).code === 'EPERM'
  }
}

/**
 * Claims a database folder for this process. The local database can only be open in one process at a time (Studio or
 * a command), and a second opener would corrupt it, so this refuses while the holder is still running. A lock left by
 * a process that has gone is taken over. Returns the release.
 */
export function holdLock(path: string, label: string): () => void {
  const mine = JSON.stringify({ pid: process.pid, label })
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      writeFileSync(path, mine, { flag: 'wx' })
      let released = false
      return () => {
        if (released)
          return
        released = true
        rmSync(path, { force: true })
      }
    }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST')
        throw error
      let holder: { pid?: number, label?: string } = {}
      try {
        holder = JSON.parse(readFileSync(path, 'utf8'))
      }
      catch {}
      if (typeof holder.pid === 'number' && alive(holder.pid))
        throw new LockedError(`The pipeline database is open in ${holder.label ?? 'another process'} (process ${holder.pid}). Close that first.`)
      rmSync(path, { force: true })
    }
  }
  throw new LockedError(`Could not claim ${path}.`)
}
