import type { ReactNode } from 'react'
import { useDialogFocus } from '@ld/react-utils'
import { EWE, FLOCK } from '@ld/thatll-do-core'
import { useRef } from 'react'
import { createPortal } from 'react-dom'
import { DogMark, SheepMark } from '@/components/field/animals'
import { PAINT } from '@/config/theme.config'

/** Pushed from the right distance they stay in a bunch. */
const TOGETHER: [x: number, y: number, angle: number][] = [
  [150, 44, -88],
  [165, 34, -92],
  [183, 40, -90],
  [201, 36, -86],
  [143, 62, -90],
  [160, 58, -94],
  [178, 60, -90],
  [196, 56, -88],
  [150, 80, -84],
  [170, 82, -90],
  [190, 78, -96],
]

/** Charged at, they go every way there is. */
const APART: [x: number, y: number, angle: number][] = Array.from({ length: 13 }, (_, i) => {
  const angle = i / 13 * 360 + (i % 3) * 7
  const away = 74 + (i % 4) * 11
  return [177 + Math.cos(angle * Math.PI / 180) * away * 1.25, 96 + Math.sin(angle * Math.PI / 180) * away * 0.86, angle]
})

function Card({ children, words }: { children: ReactNode, words: string }) {
  return (
    <figure>
      <svg viewBox="0 0 354 190" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="block w-full rounded-[1.625rem] bg-grass short:h-[9.75rem]">
        <path d="M-20 34Q177 -14 374 34V84Q177 36 -20 84ZM-20 138Q177 90 374 138V194Q177 146 -20 194Z" fill={PAINT.stripe} />
        {children}
      </svg>
      <figcaption className="mt-2 text-[1.1875rem] font-bold">{words}</figcaption>
    </figure>
  )
}

const Ring = ({ x, y, r }: { x: number, y: number, r: number }) => <circle cx={x} cy={y} r={r} fill="none" className="stroke-base-100" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="0.5 10" />

/** Shown once, the first time a flock scatters. The game waits behind it. */
export function KeepYourDistance({ onDone }: { onDone: () => void }) {
  const dialog = useRef<HTMLDivElement>(null)
  useDialogFocus(true, dialog, onDone)

  return createPortal(
    <div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-labelledby="keep-your-distance"
      tabIndex={-1}
      className="ld-fade-in fixed inset-0 z-40 flex flex-col bg-ink text-base-100"
      style={{ paddingTop: 'var(--safe-top)', paddingBottom: 'var(--safe-bottom)' }}
    >
      <div className="mx-auto flex min-h-0 w-full max-w-[34rem] flex-1 flex-col gap-6 overflow-y-auto px-[1.125rem] pb-3 pt-9 short:gap-3 short:pt-4">
        <div>
          <h1 id="keep-your-distance" className="text-[2.125rem] font-extrabold leading-tight">Keep your distance</h1>
          <p className="mt-1.5 text-[1.1875rem] font-medium leading-snug">Sheep run from the dog in every direction. How near you get decides how they run.</p>
        </div>
        <Card words="A steady push keeps them together.">
          <Ring x={172} y={152} r={74} />
          {TOGETHER.map(([x, y, angle]) => <SheepMark key={`${x} ${y}`} kind={EWE} x={x} y={y} angle={angle} size={1.25} />)}
          <DogMark dog="bess" x={172} y={152} size={0.92} />
        </Card>
        <Card words="Charge in and they’ll scatter.">
          <Ring x={177} y={100} r={FLOCK.panic * 0.8} />
          {APART.map(([x, y, angle]) => <SheepMark key={angle} kind={EWE} x={x} y={y} angle={angle} size={1.25} />)}
          <DogMark dog="bess" x={177} y={100} angle={24} size={0.92} />
        </Card>
      </div>
      <div className="mx-auto w-full max-w-[34rem] shrink-0 px-[1.125rem] pb-7 pt-2 short:pb-3">
        <button type="button" className="btn btn-main w-full bg-base-100 text-ink" data-autofocus onClick={onDone}>Got it</button>
      </div>
    </div>,
    document.body,
  )
}
