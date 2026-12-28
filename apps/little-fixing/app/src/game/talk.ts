import type { Line, Who } from '@ld/little-fixing-core'

/** What is being said, a box at a time, and what happens once it is over. */
export function createTalk(onOver: () => void) {
  let lines: Line[] = []
  let then: (() => void) | null = null
  let lastToSpeak: Who | null = null
  /** Held back until the click has been heard. */
  let soon: { lines: Line[], wait: number } | null = null

  function finish() {
    const next = then
    lines = []
    then = null
    next?.()
    onOver()
  }

  function say(says: Line[], after: (() => void) | null = null) {
    lines = says
    then = after
    lastToSpeak = null
    if (lines.length === 0)
      finish()
  }

  return {
    say,
    /** Nobody speaks for this many seconds, so a part going in has the moment to itself. */
    sayAfter(wait: number, says: Line[], after: (() => void) | null) {
      soon = { lines: says, wait }
      then = after
    },
    get line(): Line | null { return lines[0] ?? null },
    /** Whoever this is about, so that the picture keeps them in sight: who is speaking, or will be next, or was last. */
    get about(): Who | null { return lines.find(({ who }) => who !== null)?.who ?? lastToSpeak },
    get isOn() { return lines.length > 0 },
    get isWaiting() { return soon !== null },
    next() {
      lastToSpeak = lines[0]?.who ?? lastToSpeak
      lines = lines.slice(1)
      if (lines.length === 0)
        finish()
    },
    stop: finish,
    advance(seconds: number) {
      if (!soon)
        return
      soon.wait -= seconds
      if (soon.wait > 0)
        return
      const { lines: held } = soon
      soon = null
      say(held, then)
    },
  }
}

export type Talk = ReturnType<typeof createTalk>
