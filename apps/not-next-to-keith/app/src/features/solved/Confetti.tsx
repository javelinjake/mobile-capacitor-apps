import { createRng } from '@ld/utils/random/rng'

const COLOURS = ['bg-coral', 'bg-candle', 'bg-blush', 'bg-tablecloth'] as const
const PIECES = 36

/** Where each piece starts, how long it takes and when it goes. The same every time, so it never needs a new roll. */
const FALLING = (() => {
  const random = createRng(2009)
  return Array.from({ length: PIECES }, (_, index) => ({
    id: index,
    left: `${random.next() * 100}%`,
    delay: `${random.next() * 0.9}s`,
    duration: `${2.2 + random.next() * 1.6}s`,
    colour: COLOURS[index % COLOURS.length]!,
  }))
})()

/** One fall of confetti over the finished table. Not shown under Less movement. */
export function Confetti() {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true">
      {FALLING.map(({ id, left, delay, duration, colour }) => (
        <span key={id} className={`keith-confetti ${colour}`} style={{ left, animationDelay: delay, animationDuration: duration }} />
      ))}
    </div>
  )
}
