import type { TeaSign } from './tea-words'

/**
 * The view from the bus seat: the road through the windscreen with a sign for what is coming, and your tray with its
 * cup of tea. The tray leans the way you lean; the tea sloshes with the road and spills over the rim. Drawn from the
 * theme's colours. Decorative: the sign and the tea left are also said in words beside it.
 */
const INK = 'var(--color-base-content)'
const WHITE = 'var(--color-base-100)'
const SKY = 'var(--color-tile-3)'
const GRASS = 'var(--color-tile-1)'
const SIGN = 'var(--color-tile-2)'
const HOT = 'var(--color-primary)'
const TEA = 'color-mix(in oklab, var(--color-tile-2), var(--color-base-content) 45%)'

function SignFace({ sign, side }: { sign: TeaSign, side: number }) {
  if (sign === 'bend') {
    return (
      <g transform={side < 0 ? 'scale(-1 1)' : undefined}>
        <path d="M-10 14V0c0-8 6-12 14-12h4" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />
        <path d="M6-20l10 8-10 8z" fill={INK} />
      </g>
    )
  }
  if (sign === 'pothole')
    return <path d="M-18 6h8c2-10 18-10 20 0h8" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
  if (sign === 'brake')
    return <path d="M-8-18h16l10 10v16L8 18H-8L-18 8V-8z" fill={HOT} stroke={INK} strokeWidth={3} />
  return (
    <g>
      <path d="M-12 8c2-4 2-10 2-14 0-6 4-10 10-10s10 4 10 10c0 4 0 10 2 14z" fill={WHITE} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <circle cx={0} cy={12} r={3.5} fill={INK} />
    </g>
  )
}

export function TeaScene({ lean, slosh, tea, fullCup, rim, sign, side, countdown, spilling }: {
  /** -1 to 1. */
  lean: number
  slosh: number
  tea: number
  fullCup: number
  rim: number
  sign: TeaSign | null
  /** Which way the sign's bend or kick goes: minus is left. */
  side: number
  /** Seconds before the bus pulls away, or null once it has. */
  countdown: number | null
  spilling: boolean
}) {
  const level = Math.max(0, Math.min(1, tea / fullCup))
  const base = -8 - level * 54
  const tilt = Math.max(-1.4, Math.min(1.4, slosh)) * 16
  const clamp = (y: number) => Math.max(-68, Math.min(-8, y))
  const left = clamp(base + tilt)
  const right = clamp(base - tilt)
  const wet = slosh > 0 ? 1 : -1
  return (
    <svg viewBox="0 0 300 300" className="block h-auto w-full" aria-hidden="true">
      <rect x={8} y={8} width={284} height={118} fill={SKY} stroke={INK} strokeWidth={4} />
      <path d="M10 92h280v32H10z" fill={GRASS} />
      <path d="M118 92h64l40 32H78z" fill={WHITE} stroke={INK} strokeWidth={3} />
      <path d="M150 96v6M150 108v8" stroke={INK} strokeWidth={3} />
      {sign
        ? (
            <g transform="translate(232 52)">
              <g key={`${sign}:${side}`} className="ld-pop" style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
                <path d="M0 18v52" stroke={INK} strokeWidth={4} />
                <rect x={-28} y={-28} width={56} height={56} fill={SIGN} stroke={INK} strokeWidth={4} transform="rotate(45)" />
                <SignFace sign={sign} side={side} />
              </g>
            </g>
          )
        : null}
      <path d="M8 126h284" stroke={INK} strokeWidth={6} />

      <g transform={`translate(150 236) rotate(${lean * 16})`}>
        <path d="M-130 0h260l-8 14h-244z" fill={WHITE} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <path d={`M-30-8V${left}L30 ${right}V-8z`} fill={TEA} />
        <path d="M-36-72h72l-6 72h-60z" fill="none" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <path d="M34-56c22 0 22 30 0 30" fill="none" stroke={INK} strokeWidth={5} />
        <path d={`M-30 ${base}h60`} stroke={INK} strokeWidth={1.5} strokeDasharray="4 6" opacity={0.35} />
        {spilling
          ? (
              <g fill={TEA} stroke={INK} strokeWidth={2}>
                <path d={`M${wet * 38}-74c${wet * 6} 6 ${wet * 6} 12 0 12s${-wet * 6}-6 0-12z`} />
                <path d={`M${wet * 50}-54c${wet * 5} 5 ${wet * 5} 10 0 10s${-wet * 5}-5 0-10z`} />
                <path d={`M${wet * 58}-30c${wet * 4} 4 ${wet * 4} 8 0 8s${-wet * 4}-4 0-8z`} />
              </g>
            )
          : null}
        {Math.abs(slosh) > rim * 0.8 && !spilling
          ? <path d={`M${wet * 24} ${wet > 0 ? right - 6 : left - 6}q${wet * 6}-6 ${wet * 10} 0`} fill="none" stroke={INK} strokeWidth={2} />
          : null}
      </g>
      {countdown !== null
        ? (
            <g>
              <rect x={100} y={150} width={100} height={70} fill={WHITE} stroke={INK} strokeWidth={4} />
              <text x={150} y={200} textAnchor="middle" fontSize={48} fontWeight={800} fill={INK} className="ld-display">{countdown}</text>
            </g>
          )
        : null}
    </svg>
  )
}
