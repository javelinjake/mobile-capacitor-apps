import type { MatId, MatKind } from '@ld/treble-top-core'
import { matById } from '@ld/treble-top-core'
import { MAT_FACES } from './mat-faces'

const COLOURS: Record<MatKind, { ground: string, print: string, line: string }> = {
  board: { ground: 'fill-mat-board', print: 'fill-white', line: 'stroke-white' },
  dart: { ground: 'fill-mat-dart', print: 'fill-white', line: 'stroke-white' },
  score: { ground: 'fill-mat-score', print: 'fill-ink', line: 'stroke-ink' },
  luck: { ground: 'fill-mat-luck', print: 'fill-white', line: 'stroke-white' },
}

/** Boomerang’s mark is not a letter in the font, so it is drawn. */
const AROUND = 'M27 30A13 13 0 1 1 23.5 40M27.5 19.5V31.5H39.5'

/** A beer mat. The colour says what sort of thing it changes, and the words beside it say what it does. */
export function BeerMat({ mat, isFound = true, className = '' }: { mat: MatId, isFound?: boolean, className?: string }) {
  const { ground, print, line } = COLOURS[matById(mat).kind]
  const { mark, size } = MAT_FACES[mat]
  return (
    <svg viewBox="0 0 72 72" className={`shrink-0 ${isFound ? '' : 'opacity-30 grayscale'} ${className}`} fill="none" aria-hidden="true">
      <circle cx="36" cy="36" r="35" className="fill-cream" />
      <circle cx="36" cy="36" r="30" className={ground} />
      <circle cx="36" cy="36" r="26" className={line} strokeOpacity=".55" strokeWidth="1.6" strokeDasharray="3 3" />
      {mat === 'boomerang'
        ? <path d={AROUND} className={line} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        : <text x="36" y={36 + size * 0.36} textAnchor="middle" fontSize={size} className={`big-words ${print}`}>{mark}</text>}
    </svg>
  )
}
