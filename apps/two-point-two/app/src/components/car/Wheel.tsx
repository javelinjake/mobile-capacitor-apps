import type { NutColour } from './wheel-parts'
import { hexagon, NUT_CLASSES, round } from './wheel-parts'

const SPOKES = Array.from({ length: 10 }, (_, index) => index * 36)

/** A wheel round its own middle, drawn from its size alone. Decorative wherever it is used. */
export function Wheel({ radius, isWorn = false, nut = 'pink' }: {
  radius: number
  /** The old one, with its stripe rubbed off. */
  isWorn?: boolean
  nut?: NutColour
}) {
  const at = (share: number) => round(radius * share)
  const spoke = `M${at(-0.05)} ${at(-0.2)}L${at(-0.085)} ${at(-0.62)}H${at(0.085)}L${at(0.05)} ${at(-0.2)}Z`
  return (
    <>
      <circle r={radius} className="fill-tyre" />
      <circle r={at(0.9)} fill="none" className={isWorn ? 'stroke-worn' : 'stroke-lime'} strokeWidth={at(0.05)} strokeDasharray={`${at(1.1)} ${at(0.312)}`} />
      <circle r={at(0.68)} className="fill-rim" />
      <g className="fill-spoke">{SPOKES.map(turn => <path key={turn} transform={`rotate(${turn})`} d={spoke} />)}</g>
      <circle r={at(0.24)} className="fill-hub" />
      <path data-part="nut" d={hexagon(at(0.16))} className={NUT_CLASSES[nut]} />
    </>
  )
}
