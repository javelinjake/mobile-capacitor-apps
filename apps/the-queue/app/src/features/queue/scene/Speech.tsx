import type { Layout } from './layout'
import { SCENE } from './layout'

/** Anyone nearer the edge than this could be half off the screen, or on the left, behind you and your tea. */
const KEEP_IN = { left: 150, right: 40 }
const HEAD = 52

/** How wide the words are, in letters, so a short line gets a small bubble and a long one goes over three lines. */
function lettersWide(line: string): number {
  const lines = line.length <= 18 ? 1 : line.length <= 42 ? 2 : 3
  return Math.ceil(line.length / lines) + (lines === 1 ? 1 : 4)
}

/** Somebody in the nearest row, and the same one for as long as they're speaking. */
function speakerIn(layout: Layout, line: string): { x: number, top: number } | null {
  const row = layout.rows.at(-1)
  if (!row)
    return null
  const places = Array.from({ length: row.people }, (_, slot) => row.frontX + row.direction * row.spacing * slot)
    .filter(x => x > KEEP_IN.left && x < SCENE.width - KEEP_IN.right)
  const x = places[line.length % Math.max(1, places.length)]
  return x === undefined ? null : { x, top: row.y - HEAD * row.scale }
}

/** What somebody's saying, in a bubble over their head. */
export function Speech({ line, layout }: { line: string, layout: Layout }) {
  const speaker = speakerIn(layout, line)
  if (!speaker)
    return null
  // The bubble is as far along itself as the speaker is along the screen, so it can't go off either side.
  const along = `${speaker.x / SCENE.width * 100}%`
  return (
    <div className="say pointer-events-none absolute z-10 w-max" style={{ left: along, bottom: `calc(${(1 - speaker.top / SCENE.height) * 100}% + 1.75rem)`, translate: `-${along}` }}>
      <p className="rounded-field bg-white px-4 py-3 text-center text-[1.0625rem] font-bold leading-[1.3] text-balance" style={{ maxWidth: `min(15.5rem, ${lettersWide(line) * 0.56 + 2}rem)` }}>{line}</p>
      <svg viewBox="0 0 26 26" width="26" height="26" aria-hidden="true" className="absolute top-full -mt-px fill-white" style={{ left: `clamp(1rem, calc(${along} - 0.5rem), calc(100% - 2.5rem))` }}><path d="M8 0L0 26 26 0Z" /></svg>
    </div>
  )
}
