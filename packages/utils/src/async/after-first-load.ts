/** The parts of the browser this needs, so it can be tested without one. */
export interface LoadHost {
  document?: { readyState: string }
  addEventListener?: (type: 'load', listener: () => void, options?: { once: boolean }) => void
  removeEventListener?: (type: 'load', listener: () => void) => void
  requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number
  cancelIdleCallback?: (handle: number) => void
}

/**
 * Runs `task` once the page has loaded, the first screen has had `delayMs` to fill, and the browser is idle. Use it for
 * work nobody is waiting for, such as fetching the other tabs' code: a browser is often "idle" while the first screen is
 * still waiting for its own code or data, and downloads started then compete with it. Returns a cancel function.
 */
export function afterFirstLoad(task: () => void, delayMs = 3000, host: LoadHost = globalThis as unknown as LoadHost): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  let idle: number | undefined

  const schedule = () => {
    timer = setTimeout(() => {
      if (host.requestIdleCallback)
        idle = host.requestIdleCallback(task, { timeout: 4000 })
      else
        task()
    }, delayMs)
  }

  const loading = host.document !== undefined && host.document.readyState !== 'complete'
  if (loading)
    host.addEventListener?.('load', schedule, { once: true })
  else
    schedule()

  return () => {
    host.removeEventListener?.('load', schedule)
    clearTimeout(timer)
    if (idle !== undefined)
      host.cancelIdleCallback?.(idle)
  }
}
