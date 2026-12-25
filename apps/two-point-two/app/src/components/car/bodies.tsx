import type { CarId } from '@ld/two-point-two-core'
import type { ReactNode } from 'react'

/**
 * Every car from the side, nose to the left, drawn round its own middle with the ground at 50. None of them is a real one,
 * and none ever should be.
 */
interface Drawing {
  /** Front, then back. */
  wheels: readonly [{ x: number, y: number, radius: number }, { x: number, y: number, radius: number }]
  body: ReactNode
}

const OUTLINE = { strokeWidth: 4, strokeLinejoin: 'round' } as const

/** The number on the side. Decorative, like the car. */
function Number22({ x, y, className = 'fill-tar' }: { x: number, y: number, className?: string }) {
  return <text x={x} y={y} textAnchor="middle" className={`font-big text-[24px] font-bold ${className}`}>22</text>
}

const RACER: Drawing = {
  wheels: [{ x: -104, y: 16, radius: 33 }, { x: 116, y: 14, radius: 37 }],
  body: (
    <>
      <path d="M-172 14L-150 -4L-60 -12L-34 -32Q-20 -46 8 -46L18 -34L66 -30L120 -52H146L150 -14L140 20H-120L-172 22Z" className="fill-white stroke-tar" {...OUTLINE} />
      <path d="M-60 -12L-34 -32L-22 -10L60 -2L140 8V20H-90Z" className="fill-pink" />
      <path d="M118 -78H168V-66H156L150 -30H138L142 -66H118Z" className="fill-tar" />
      <path d="M-196 20H-150V28H-196Z" className="fill-tar" />
      <path d="M-34 -32Q-28 -44 -10 -44L-6 -34Z" className="fill-tar" />
      <circle cx="-18" cy="-44" r="13" className="fill-lime stroke-tar" strokeWidth="4" />
      <Number22 x={42} y={12} />
    </>
  ),
}

const VAN: Drawing = {
  wheels: [{ x: -104, y: 22, radius: 28 }, { x: 108, y: 22, radius: 28 }],
  body: (
    <>
      <path d="M-172 22V-6Q-170 -18 -156 -22L-134 -28L-112 -66Q-107 -74 -96 -74H154Q166 -74 166 -62V22Z" className="fill-white stroke-tar" {...OUTLINE} />
      <path d="M-170 2H164V20H-170Z" className="fill-pink" />
      <path d="M-122 -30L-103 -60Q-100 -64 -94 -64H-62V-30Z" className="fill-rim" />
      <path d="M-52 -72V20M46 -72V20" className="stroke-tar" strokeWidth="3" fill="none" />
      <path d="M-44 -24H-26M54 -24H72" className="stroke-tar" strokeWidth="5" strokeLinecap="round" />
      <circle cx="-160" cy="-4" r="7" className="fill-lime stroke-tar" strokeWidth="3" />
      <path d="M-182 14H-164V28H-182Z" className="fill-tar" />
      <Number22 x={110} y={-18} />
    </>
  ),
}

const TRACTOR: Drawing = {
  wheels: [{ x: -104, y: 22, radius: 28 }, { x: 96, y: 0, radius: 50 }],
  body: (
    <>
      <path d="M-84 -38V-88H-74V-38Z" className="fill-tar" />
      <path d="M-8 14V-90H82L104 -20V14Z" className="fill-white stroke-tar" {...OUTLINE} />
      <path d="M4 -78H72L86 -32H4Z" className="fill-line stroke-tar" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="36" cy="-52" r="12" className="fill-lime stroke-tar" strokeWidth="4" />
      <path d="M-20 -100H92V-88H-20Z" className="fill-tar" />
      <path d="M-140 16V-30Q-140 -40 -130 -40H-4V16Z" className="fill-pink stroke-tar" {...OUTLINE} />
      <path d="M-128 -28V4M-116 -28V4" className="stroke-tar" strokeWidth="4" strokeLinecap="round" />
      <path d="M34 0Q40 -58 96 -58Q152 -58 158 0H144Q140 -44 96 -44Q52 -44 48 0Z" className="fill-pink stroke-tar" {...OUTLINE} />
      <Number22 x={-62} y={-4} />
    </>
  ),
}

const TUK_TUK: Drawing = {
  wheels: [{ x: -102, y: 26, radius: 24 }, { x: 88, y: 26, radius: 24 }],
  body: (
    <>
      <path d="M-138 20V-2Q-136 -20 -114 -26L-94 -32L-76 -80H128V22H-122Z" className="fill-white stroke-tar" {...OUTLINE} />
      <path d="M-78 -36L-64 -72H-40V-36Z" className="fill-line stroke-tar" strokeWidth="3" strokeLinejoin="round" />
      <path d="M-26 -72H46V-8Q40 4 26 4H-26Z" className="fill-rim" />
      <path d="M-12 -16H34V-2H-12Z" className="fill-pink" />
      <circle cx="4" cy="-44" r="12" className="fill-lime stroke-tar" strokeWidth="4" />
      <path d="M-90 -82Q-90 -98 -74 -98H122Q140 -98 140 -80Z" className="fill-pink stroke-tar" {...OUTLINE} />
      <path d="M-120 8H126V20H-122Z" className="fill-pink" />
      <circle cx="-126" cy="-6" r="7" className="fill-lime stroke-tar" strokeWidth="3" />
      <Number22 x={88} y={-28} />
    </>
  ),
}

const HEARSE: Drawing = {
  wheels: [{ x: -112, y: 22, radius: 28 }, { x: 116, y: 22, radius: 28 }],
  body: (
    <>
      <path d="M-182 22V-4Q-180 -16 -162 -19L-98 -28L-68 -62Q-62 -70 -50 -70H148Q172 -70 176 -46L180 22Z" className="fill-tar stroke-tar" {...OUTLINE} />
      <path d="M-82 -28L-56 -58H-22V-28Z" className="fill-line" />
      <path d="M-10 -58H142Q158 -58 161 -44L163 -24H-10Z" className="fill-line" />
      <path d="M4 -24V-34H146V-24Z" className="fill-spoke" />
      {[14, 38, 62, 86, 110, 134].map((x, index) => (
        <g key={x} className={index % 3 === 1 ? 'fill-white' : 'fill-pink'}>
          <circle cx={x} cy="-42" r="8" />
          <circle cx={x + 11} cy="-37" r="6" />
        </g>
      ))}
      <path d="M-174 -4H176" className="stroke-line" strokeWidth="3" />
      <circle cx="-170" cy="4" r="7" className="fill-lime" />
      <Number22 x={-36} y={16} className="fill-white" />
    </>
  ),
}

export const DRAWINGS: Record<CarId, Drawing> = { 'racer': RACER, 'van': VAN, 'tractor': TRACTOR, 'tuk-tuk': TUK_TUK, 'hearse': HEARSE }
