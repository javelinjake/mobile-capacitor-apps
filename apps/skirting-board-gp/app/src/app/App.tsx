import type { LayoutId } from '@ld/skirting-board-gp-core'
import { useMemo, useState } from 'react'
import { RaceView } from '@/features/race/RaceView'
import { renderNow } from '@/lib/clock'

const PREVIEW_INSETS = { top: 150, bottom: 170 }
const ORDER: LayoutId[] = ['bedroom', 'flyover', 'hallway']
const params = new URLSearchParams(globalThis.location.search)
const count = Number(params.get('cars') ?? 5)
const still = params.has('still')

/** Temporary preview of the race while the house screen is built. */
export function App() {
  const [layout, setLayout] = useState((params.get('layout') ?? 'bedroom') as LayoutId)
  const [follow, setFollow] = useState<number | null>(null)
  const field = useMemo(() => {
    const phases = Array.from({ length: count }, (_, slot) => (slot < count - 1 ? ((slot * 0.37) % 1) * 3_600_000 : -100_000))
    return { phases, rates: phases.map((_, slot) => (still ? 0 : slot % 2 ? 200 : 300)), lapWork: 3_600_000, at: renderNow() }
  }, [])
  return (
    <main className="app-shell relative h-full overflow-hidden bg-base-100">
      <RaceView
        layout={layout}
        revealLayout
        field={field}
        tier="standard"
        reducedMotion={false}
        insets={PREVIEW_INSETS}
        active
        follow={follow}
        onFollow={setFollow}
        sign={layout === 'hallway' ? 'STUDY · 100 LAPS' : null}
      />
      <div className="absolute inset-x-0 bottom-8 flex justify-center gap-2">
        <button type="button" className="btn btn-primary" onClick={() => setLayout(ORDER[(ORDER.indexOf(layout) + 1) % ORDER.length]!)}>{`Next: ${layout}`}</button>
        <button type="button" className="btn" onClick={() => setFollow(null)}>{follow === null ? 'Room' : `#${follow}`}</button>
      </div>
    </main>
  )
}
