import type { Expression } from './jar-shape'

const LINE = { strokeWidth: 4.5, strokeLinecap: 'round', fill: 'none' } as const

const FEATURES: Record<Expression, () => React.JSX.Element> = {
  smiling: () => (
    <>
      <circle cx="-16" r="5.5" className="fill-crust" />
      <circle cx="16" r="5.5" className="fill-crust" />
      <path d="M-9 11Q0 21 9 11" className="stroke-crust" {...LINE} />
    </>
  ),
  sleepy: () => (
    <>
      <path d="M-22 0q6 6 12 0M10 0q6 6 12 0" className="stroke-crust" {...LINE} />
      <circle cy="14" r="4" className="fill-crust" />
    </>
  ),
  delighted: () => (
    <>
      <circle cx="-17" cy="-2" r="7" className="fill-crust" />
      <circle cx="17" cy="-2" r="7" className="fill-crust" />
      <circle cx="-15" cy="-4" r="2.5" className="fill-white" />
      <circle cx="19" cy="-4" r="2.5" className="fill-white" />
      <path d="M-10 11Q0 30 10 11Z" className="fill-crust" />
    </>
  ),
  frowning: () => (
    <>
      <circle cx="-16" cy="2" r="5" className="fill-crust" />
      <circle cx="16" cy="2" r="5" className="fill-crust" />
      <path d="M-24 -9L-9 -5M24 -9L9 -5" className="stroke-crust" {...LINE} strokeWidth={4} />
      <path d="M-9 17Q0 9 9 17" className="stroke-crust" {...LINE} />
    </>
  ),
}

export function Face({ expression, y, scale }: { expression: Expression, y: number, scale: number }) {
  const Features = FEATURES[expression]
  return (
    <g transform={`translate(0 ${y}) scale(${scale})`}>
      <Features />
      <circle cx="-30" cy="11" r="6" className="fill-cheek" opacity=".7" />
      <circle cx="30" cy="11" r="6" className="fill-cheek" opacity=".7" />
    </g>
  )
}
