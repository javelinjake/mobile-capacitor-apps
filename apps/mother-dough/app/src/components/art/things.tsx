import type { BakeId } from '@ld/mother-dough-core'

export function FlourBag({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="-52 -88 104 156" className={className} aria-hidden="true">
      <path d="M-44 -70H44L50 60Q0 70 -50 60Z" className="fill-white" />
      <path d="M-44 -70L-34 -86H34L44 -70Z" className="fill-flour-fold" />
      <rect x="-40" y="-34" width="80" height="52" className="fill-accent" />
      <text y="1" textAnchor="middle" fontSize="22" className="fill-white font-display font-bold">FLOUR</text>
    </svg>
  )
}

/** `full` goes from 0 to 1, with the water slider. */
export function Jug({ full, className = '' }: { full: number, className?: string }) {
  const top = Math.round(38 - 80 * full)
  const spread = (y: number) => 3 * (46 - y) / 60
  return (
    <svg viewBox="-50 -66 112 124" className={className} aria-hidden="true">
      <path d="M-30 -60H34L28 50Q0 58 -24 50Z" className="fill-white" opacity=".85" />
      <path d={`M${-21 - spread(top) * 1.7} ${top}H${27 + spread(top) * 1.4}L27 46Q0 54 -21 46Z`} className="fill-water" />
      <path d="M-30 -60L-44 -52L-28 -44M34 -40Q60 -36 54 -4Q50 14 30 16" className="stroke-white" strokeWidth="8" fill="none" />
    </svg>
  )
}

/** What comes out of the oven, or off the pan. */
const PLATES: Record<BakeId, () => React.JSX.Element> = {
  pancakes: () => (
    <>
      {[24, 13, 2].map(y => <ellipse key={y} cy={y} rx="44" ry="13" className="fill-loaf stroke-dough" strokeWidth="3.5" />)}
      <path d="M-9 -7L8 -11L14 -2L-3 3Z" className="fill-cloth-mustard" />
    </>
  ),
  loaf: () => (
    <>
      <path d="M-50 20Q-60 -26 0 -30Q60 -26 50 20Q0 30 -50 20Z" className="fill-loaf" />
      <path d="M-32 -10l18 20M-6 -18l16 26M22 -16l12 20" className="stroke-dough" strokeWidth="7" strokeLinecap="round" />
    </>
  ),
  pizza: () => (
    <>
      <circle r="40" className="fill-loaf" />
      <circle r="32" className="fill-jam" />
      {[[-13, -12, 9], [12, -9, 8], [-4, 13, 10], [18, 13, 6], [-22, 7, 5]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} className="fill-dough" />)}
      <path d="M2 -2q7 -8 12 0q-5 5 -12 0M-14 3q-4 -8 3 -10q4 6 -3 10" className="fill-cloth-green" />
    </>
  ),
  focaccia: () => (
    <>
      <rect x="-52" y="-24" width="104" height="50" rx="14" className="fill-loaf" />
      {[[-34, -9], [-12, -12], [12, -8], [34, -11], [-24, 11], [0, 9], [24, 12]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" className="fill-string" opacity=".55" />)}
      <path d="M-38 6l14 -10M-2 -2l12 8M26 2l14 -6" className="stroke-cloth-green" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  crumpets: () => (
    <>
      <path d="M-48 -2V14Q-48 28 0 28Q48 28 48 14V-2Z" className="fill-loaf" />
      <ellipse cy="-2" rx="48" ry="18" className="fill-dough" />
      {[[-30, -4], [-17, 5], [-14, -9], [0, 0], [4, -12], [6, 9], [18, -4], [28, 3], [-32, 4]].map(([x, y]) => <ellipse key={`${x} ${y}`} cx={x} cy={y} rx="3.5" ry="2.5" className="fill-loaf" />)}
    </>
  ),
}

export function BakePicture({ id, className = '' }: { id: BakeId, className?: string }) {
  const Picture = PLATES[id]
  return <svg viewBox="-60 -42 120 84" className={className} aria-hidden="true"><Picture /></svg>
}
