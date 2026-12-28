/** Seconds to fade out through a door, and the same again to fade in. */
const FADE = 0.2

/** Out to dark, the thing nobody should see happen, and in again. */
export function createFade() {
  let now: { along: number, halfway: (() => void) | null } | null = null
  return {
    get isOn() { return now !== null },
    /** From 0 to 1. */
    get dark() { return now ? 1 - Math.abs(1 - now.along) : 0 },
    /** From as dark as it already is, or the room would light up for a moment first. */
    through(halfway: () => void, from = 0) {
      now = { along: from, halfway }
    },
    advance(seconds: number) {
      if (!now)
        return
      now.along += seconds / FADE
      if (now.along >= 1 && now.halfway) {
        const { halfway } = now
        now.halfway = null
        halfway()
      }
      if (now.along >= 2)
        now = null
    },
  }
}

export type Fade = ReturnType<typeof createFade>
