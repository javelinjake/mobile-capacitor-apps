import { COUNCIL, PAINT } from '../palette'

/** Maureen, a hen: the only key. */
export function Maureen() {
  return (
    <>
      <path d="M96 122C94 170 62 196 74 262H262C272 196 236 156 196 132Z" fill={PAINT.hen} />
      <path d="M196 132C236 156 272 196 262 262H214C232 208 222 164 180 142Z" fill={PAINT.henWing} />
      <path d="M94 128Q84 158 96 178l14-12 12 16 14-14 14 14 14-16 16 12 12-18Q206 146 190 128Z" fill={PAINT.hackles} />
      <path d="M112 54Q104 22 124 26Q130 8 146 22Q162 10 166 30Q184 30 174 60Z" fill={PAINT.comb} />
      <circle cx="140" cy="88" r="42" fill={PAINT.hen} />
      <path d="M106 112Q96 138 110 142Q124 138 120 114Z" fill={PAINT.comb} />
      <path d="M102 86Q86 87 70 100Q86 101 102 106Z" fill={COUNCIL.mustard} />
      <path d="M70 100Q86 100 104 98L102 106Q86 102 70 100Z" fill={PAINT.beakShade} />
      <circle cx="126" cy="82" r="6" fill={COUNCIL.ink} />
      <circle cx="124" cy="80" r="1.9" fill={COUNCIL.white} />
      <circle cx="180" cy="212" r="20" fill="none" stroke={PAINT.steel} strokeWidth="6" />
      <path d="M170 228L156 256M184 232L188 258" stroke={COUNCIL.mustard} strokeWidth="8" strokeLinecap="round" />
      <path d="M152 248l10 5M192 250l-9 3" stroke={COUNCIL.mustard} strokeWidth="5" />
    </>
  )
}
