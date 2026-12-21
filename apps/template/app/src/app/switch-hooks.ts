/**
 * A guest who creates an account signs in to it, and the guest user is then merged away by the server. Writes still
 * queued under the guest would never be sent. The session scope registers a hook here so the store can flush them
 * first; the hook answers how many are still unsent, so the sign-in can stop and say so instead of losing them.
 */
let beforeUserSwitch: () => Promise<number> = async () => 0

/**
 * Set while a sign-in or sign-out is changing the credentials requests carry. The outbox checks it before every
 * write, so nothing queued by one person goes out under the next person's session.
 */
let switching = false

export function setBeforeUserSwitch(hook: () => Promise<number>) {
  beforeUserSwitch = hook
}

/** Sends the guest's queued writes and answers how many could not be sent. A failing hook counts as none sent. */
export async function runBeforeUserSwitch(): Promise<number> {
  try {
    return await beforeUserSwitch()
  }
  catch {
    return Number.POSITIVE_INFINITY
  }
}

export function isSwitchingUser() {
  return switching
}

/** Runs `change` (a sign-in, a sign-out) with every outbox paused, and lets them go again after. */
export async function whileSwitchingUser<T>(change: () => Promise<T>): Promise<T> {
  switching = true
  try {
    return await change()
  }
  finally {
    switching = false
  }
}

/** A guest still has writes this device could not send. Signing in now would leave them behind. */
export class UnsentGuestWritesError extends Error {
  constructor(readonly count: number) {
    super(Number.isFinite(count)
      ? `${count === 1 ? 'A change' : `${count} changes`} you made as a guest ${count === 1 ? 'has' : 'have'} not been saved yet. Connect to the internet, wait a moment, then sign in.`
      : 'Changes you made as a guest could not be checked. Connect to the internet, wait a moment, then sign in.')
    this.name = 'UnsentGuestWritesError'
  }
}
