import { COUNCIL, PAINT } from '../palette'

/** Brenda, a goose: a hi-vis jacket and a whistle. */
export function Brenda() {
  return (
    <>
      <path d="M104 60C96 120 74 190 72 262H264C272 200 226 170 188 158C178 130 176 100 176 60Z" fill={PAINT.goose} />
      <path d="M196 160C240 172 272 206 264 262H214C230 214 214 180 180 166Z" fill={PAINT.gooseWing} />
      <path d="M92 170L74 262H262Q268 214 236 184L196 164L170 206L128 206Z" fill={PAINT.hiVis} />
      <path d="M86 226H266M82 244H266" stroke={PAINT.reflective} strokeWidth="9" />
      <path d="M128 206L122 262M172 206L178 262" stroke={PAINT.hiVisSeam} strokeWidth="5" />
      <circle cx="140" cy="58" r="40" fill={PAINT.goose} />
      <path d="M108 74Q104 100 122 104Q132 88 128 70Z" fill={COUNCIL.white} />
      <path d="M104 47Q77 48 50 66Q77 70 104 77Z" fill={PAINT.bill} />
      <path d="M50 66Q77 67 106 64L104 77Q77 70 50 66Z" fill={PAINT.billShade} />
      <circle cx="128" cy="50" r="6" fill={COUNCIL.ink} />
      <circle cx="126" cy="48" r="1.9" fill={COUNCIL.white} />
      <path d="M110 34L138 42" stroke={COUNCIL.ink} strokeWidth="7" strokeLinecap="round" />
      <path d="M112 112Q138 128 172 108" fill="none" stroke={COUNCIL.stamp} strokeWidth="6" />
      <circle cx="142" cy="138" r="12" fill={PAINT.steel} />
      <rect x="118" y="130" width="20" height="10" rx="3" fill={PAINT.steel} />
    </>
  )
}
