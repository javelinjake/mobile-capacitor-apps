import { COUNCIL, PROPS } from '../palette'

/** The council chamber after dark, with a light on whoever is about to regret something. */
export function Chamber({ lightX = 195 }: { lightX?: number }) {
  return (
    <g>
      <rect width="390" height="350" fill={COUNCIL.ink} />
      <path d="M0 0H390V60Q195 92 0 60Z" fill={PROPS.night} />
      <circle cx={lightX} cy="20" r="150" fill={COUNCIL.chamber} opacity="0.35" />
      <path d="M0 262H390V350H0Z" fill={PROPS.night} />
    </g>
  )
}

/** The bench at the front of the chamber. Birds go behind it. */
export function Table() {
  return (
    <g>
      <path d="M-10 298H400V350H-10Z" fill={PROPS.cloth} />
      <path d="M-10 284H400V298H-10Z" fill={PROPS.tableTop} />
      <path d="M-10 298H400V306H-10Z" fill={PROPS.clothShade} />
    </g>
  )
}

const FLAGS = [12, 58, 104, 150, 196, 242, 288, 334, 380]
const FLAG_COLOURS = [COUNCIL.stamp, COUNCIL.mustard, COUNCIL.white]

/** Left up since the last one. */
export function Bunting() {
  return (
    <g>
      <path d="M-10 26Q195 84 400 26" fill="none" stroke={COUNCIL.white} strokeWidth="3" />
      {FLAGS.map((x, index) => {
        const y = 26 + 29 * (1 - ((x - 195) / 205) ** 2)
        return <path key={x} d={`M${x - 15} ${y - 1}H${x + 15}L${x} ${y + 30}Z`} fill={FLAG_COLOURS[index % FLAG_COLOURS.length]} />
      })}
    </g>
  )
}

type Weather = 'day' | 'dusk' | 'night'
const SKIES: Record<Weather, string> = { day: COUNCIL.sky, dusk: PROPS.dusk, night: COUNCIL.ink }

/** The green, in most weathers. */
export function Green({ weather = 'day' }: { weather?: Weather }) {
  return (
    <g>
      <rect width="390" height="350" fill={SKIES[weather]} />
      {weather === 'dusk' ? <circle cx="300" cy="150" r="54" fill={COUNCIL.mustard} /> : null}
      {weather === 'night' ? <circle cx="330" cy="62" r="26" fill={COUNCIL.sand} /> : null}
      <path d="M0 214Q110 176 230 208T390 196V350H0Z" fill={PROPS.grassShade} />
      <path d="M0 256Q195 226 390 256V350H0Z" fill={PROPS.grass} />
    </g>
  )
}

/** Two feet deep. */
export function Pond({ x = 195, y = 300, wide = 170 }: { x?: number, y?: number, wide?: number }) {
  return (
    <g>
      <ellipse cx={x} cy={y} rx={wide} ry={wide * 0.21} fill={PROPS.waterDeep} />
      <ellipse cx={x} cy={y + 3} rx={wide * 0.94} ry={wide * 0.18} fill={PROPS.water} />
      <path d={`M${x - wide * 0.6} ${y}q12 -8 24 0t24 0M${x + wide * 0.2} ${y + 10}q12 -8 24 0t24 0`} fill="none" stroke={COUNCIL.white} strokeWidth="4" strokeLinecap="round" />
    </g>
  )
}

/** Officially, the sea. */
export function Sea() {
  return (
    <g>
      <rect width="390" height="350" fill={COUNCIL.sky} />
      <path d="M0 210H390V350H0Z" fill={PROPS.waterDeep} />
      {[232, 262, 292, 322].map((y, index) => (
        <path key={y} d={`M${-30 + index * 14} ${y}q20 -16 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0`} fill="none" stroke={index % 2 ? PROPS.water : COUNCIL.haze} strokeWidth="6" strokeLinecap="round" />
      ))}
    </g>
  )
}
