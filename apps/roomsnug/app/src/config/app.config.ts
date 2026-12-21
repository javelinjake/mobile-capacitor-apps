/** The product's name. Every screen reads it from here, so a rename is one line. */
export const APP_NAME = 'Muddle Club'

export const appConfig = {
  name: APP_NAME,
  projectId: 'roomsnug',
  /** How often the Join screen asks which counters are still free. */
  summaryEveryMs: 4000,
  reconnect: {
    /** Waits between tries: the first is quick, then longer, capped at the last. */
    waitsMs: [500, 1000, 2000, 4000, 8000],
    /** The server said slow down: its lock-out for too many tries lasts a minute, so wait that long. */
    slowDownMs: 60_000,
    /** Tries before giving up and saying so: about five minutes of the waits above. */
    attempts: 40,
  },
}
