import { COUNCIL, PAINT } from '../palette'

/** Cllr Pike, a heron: a very long neck and a green tie. */
export function Pike() {
  return (
    <>
      <path d="M118 48C106 110 150 130 112 184C92 214 84 236 84 262H258C268 206 230 170 176 164C192 120 168 90 170 48Z" fill={PAINT.heron} />
      <path d="M176 166C232 172 270 208 258 262H206C222 220 204 184 168 178Z" fill={PAINT.heronWing} />
      <path d="M130 100Q152 134 124 184" fill="none" stroke={COUNCIL.white} strokeWidth="10" />
      <path d="M132 104Q152 136 128 180" fill="none" stroke={PAINT.slate} strokeWidth="4" strokeDasharray="8 8" />
      <circle cx="142" cy="50" r="31" fill={COUNCIL.white} />
      <path d="M126 28Q160 14 216 44Q172 42 158 50Z" fill={PAINT.cassock} />
      <path d="M116 46Q74 47 32 64Q74 61 116 66Z" fill={COUNCIL.mustard} />
      <path d="M32 64Q74 60 118 58L116 66Q74 62 32 64Z" fill={PAINT.beakShade} />
      <circle cx="132" cy="46" r="10.5" fill={PAINT.paleEye} />
      <circle cx="132" cy="46" r="5.5" fill={COUNCIL.ink} />
      <circle cx="130" cy="44" r="1.8" fill={COUNCIL.white} />
      <path d="M112 188L136 208L160 186L148 262H116Z" fill={COUNCIL.white} />
      <path d="M136 204L126 216L132 262H146L148 216Z" fill={PAINT.badge} />
    </>
  )
}
