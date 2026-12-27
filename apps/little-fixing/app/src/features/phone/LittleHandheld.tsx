import type { ReactNode } from 'react'
import type { Shell } from '@/lib/prefs'

/** Where the printer has left its lines, down the 56 pixels of it. */
const LINES = Array.from({ length: 13 }, (_, index) => 2 + index * 4)

/** What the four out of the book have on top of the lines: a grain, a sheen, a light in it, and a polish. */
const SHINE: Partial<Record<Shell, ReactNode>> = {
  wood: [4, 7, 31, 33, 40, 47, 49].map(y => <rect key={y} x={1 + y % 5} y={y} width={29 - y % 5 - y % 7} height="1" className="fill-shell-shade" />),
  silk: <path d="M1 34 L30 14 V24 L1 44 Z M1 52 L30 32 V35 L1 55 Z" className="fill-shell-light" />,
  glow: <path d="M1 1 H30 V3 H3 V55 H1 Z M28 3 H30 V55 H28 Z M3 53 H28 V55 H3 Z" className="fill-shell-light" />,
  brass: <path d="M1 3 H30 V4 H1 Z M1 32 H30 V34 H1 Z M1 48 H30 V49 H1 Z" className="fill-shell-light" />,
}

/** The handheld drawn small, in one of the plastics it can be printed in. The colours are the real one’s. */
export function LittleHandheld({ shell }: { shell: Shell }) {
  return (
    <svg data-shell={shell} className="lf-little-handheld" viewBox="0 0 31 56" aria-hidden="true" shapeRendering="crispEdges">
      <rect width="31" height="56" className="fill-shell-edge" />
      <rect x="1" y="1" width="29" height="54" className="fill-shell" />
      {LINES.map(y => <rect key={y} x="1" y={y} width="29" height="2" className="fill-shell-line" />)}
      {SHINE[shell]}
      <rect x="3" y="5" width="25" height="25" className="fill-plate" />
      <rect x="5" y="8" width="21" height="18" className="lf-little-grass" />
      <rect x="5" y="8" width="21" height="6" className="lf-little-sky" />
      <rect x="14" y="15" width="3" height="3" className="fill-speech" />
      <rect x="14" y="18" width="3" height="4" className="fill-accent" />
      <rect x="6" y="35" width="3" height="9" className="fill-plate" />
      <rect x="3" y="38" width="9" height="3" className="fill-plate" />
      <rect x="17" y="35" width="4" height="4" className="fill-button-b" />
      <rect x="22" y="39" width="6" height="6" className="fill-button-a" />
      <rect x="10" y="50" width="11" height="3" className="fill-plate" />
    </svg>
  )
}
