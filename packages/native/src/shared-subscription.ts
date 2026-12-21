type Stop = () => Promise<void> | void

/**
 * Reference-counted async start/stop so React Strict Mode can mount,
 * unmount, and mount again without leaking native listeners.
 *
 * Starting and stopping run one at a time, in order. Each step looks at the
 * subscriber count when it runs, so releasing and subscribing again in the
 * same tick (Strict Mode, a remount on sign-in) keeps exactly one listener.
 */
export function createSharedSubscription(start: () => Promise<Stop>) {
  let subscribers = 0
  let stop: Stop | null = null
  let queue: Promise<void> = Promise.resolve()

  async function reconcile() {
    if (subscribers > 0 && !stop) {
      try {
        stop = await start()
      }
      catch {
        stop = null
      }
      return
    }

    if (subscribers === 0 && stop) {
      const current = stop
      stop = null
      try {
        await current()
      }
      catch {}
    }
  }

  function schedule() {
    queue = queue.then(reconcile)
  }

  function subscribe() {
    subscribers += 1
    schedule()

    let released = false

    return () => {
      if (released)
        return
      released = true
      subscribers -= 1
      schedule()
    }
  }

  return {
    subscribe,
    subscriberCount: () => subscribers,
  }
}
