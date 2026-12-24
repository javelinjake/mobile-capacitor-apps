import type { Person } from '@ld/not-next-to-keith-core'
import type { HairStyle, Mood, Mouth } from './looks'
import { lookIn } from './looks'
import { FACE, HAT, PEOPLE_COLOURS, ROOM } from './palette'

/** Curls sit in a ring round the top of the head. */
const CURLS = [[-14.7, 4.5], [-17, -4], [-14.7, -12.5], [-8.5, -18.7], [0, -21], [8.5, -18.7], [14.7, -12.5], [17, -4], [14.7, 4.5]] as const

const FRINGE = 'M-17 -2Q-8 -14 17 -4Q12 -18 0 -17Q-13 -17 -17 -2Z'
const LONG_HAIR = 'M-23 -2A23 23 0 0 1 23 -2V22Q12 28 0 26Q-12 28 -23 22Z'

const MOUTHS: Record<Mouth, { path: string, width: number }> = {
  smile: { path: 'M-6 9Q0 15 6 9', width: 2.4 },
  flat: { path: 'M-5 11H5', width: 2.4 },
  frown: { path: 'M-6 13Q0 7 6 13', width: 2.6 },
}

/** The hair that is drawn before the head, so the head sits on top of it. */
function HairBehind({ style, colour }: { style: HairStyle, colour: string }) {
  switch (style) {
    case 'curly':
      return CURLS.map(([x, y]) => <circle key={`${x},${y}`} cx={x} cy={y} r="9" fill={colour} />)
    case 'tufts':
      return [-18, 18].map(x => <circle key={x} cx={x} cy="3" r="7" fill={colour} />)
    case 'long':
      return <path d={LONG_HAIR} fill={colour} />
    case 'bun':
      return (
        <>
          <circle cy="-25" r="9" fill={colour} />
          <circle cy="-3" r="23" fill={colour} />
        </>
      )
    case 'short':
      return <circle cy="-3" r="23" fill={colour} />
  }
}

function hasFringe(style: HairStyle): boolean {
  return style === 'short' || style === 'long' || style === 'bun'
}

function Glasses() {
  return [-7, 7].map(x => <circle key={x} cx={x} cy="2" r="6.5" fill="none" stroke={FACE.line} strokeWidth="1.8" />)
}

function Hat() {
  return (
    <>
      <ellipse cy="-14" rx="26" ry="6" fill={HAT} />
      <path d="M-14 -15Q-12 -30 0 -30Q12 -30 14 -15Z" fill={HAT} />
    </>
  )
}

function Veil() {
  return (
    <>
      <path d="M-20 -14Q0 -34 20 -14L28 24Q14 30 14 12L12 -8Q0 -18 -12 -8L-14 12Q-14 30 -28 24Z" fill={ROOM.white} opacity=".92" />
      <circle cx="-8" cy="-20" r="4" fill={ROOM.coral} />
      <circle cx="1" cy="-23" r="4.5" fill={ROOM.blush} />
      <circle cx="10" cy="-20" r="4" fill={ROOM.coral} />
    </>
  )
}

export interface FaceProps {
  person: Person
  mood?: Mood
  /** One of the couple today. Some of them wear a veil for it. */
  married?: boolean
  /** Where the eyes point, from -1 to 1 each way. Straight ahead by default. */
  looking?: { x: number, y: number }
}

const STRAIGHT_AHEAD = { x: 0, y: 0 }

/** One relative's head, about 50 across and centred on 0, 0. Put it inside an `<svg>`. */
export function Face({ person, mood = 'usual', married = false, looking = STRAIGHT_AHEAD }: FaceProps) {
  const look = lookIn(person, mood)
  const { skin, hair } = PEOPLE_COLOURS[person]
  const mouth = MOUTHS[look.mouth]
  const wearsVeil = married && look.veil === true
  const eyeHeight = look.brows ? 3 : 1

  return (
    <g>
      <HairBehind style={look.style} colour={hair} />
      <circle cy="3" r="18" fill={skin} />
      {hasFringe(look.style) ? <path d={FRINGE} fill={hair} /> : null}
      <g transform={`translate(${looking.x * 2.6} ${looking.y * 2})`}>
        <circle cx="-6" cy={eyeHeight} r="2.4" fill={FACE.line} />
        <circle cx="6" cy={eyeHeight} r="2.4" fill={FACE.line} />
      </g>
      {look.brows ? <path d="M-11 -6L-3 -2M11 -6L3 -2" stroke={FACE.line} strokeWidth="2.6" strokeLinecap="round" /> : null}
      <path d={mouth.path} fill="none" stroke={FACE.line} strokeWidth={mouth.width} strokeLinecap="round" />
      {look.moustache ? <path d="M-9 8Q0 3 9 8Q0 11 -9 8Z" fill={FACE.moustache} /> : null}
      {look.glasses ? <Glasses /> : null}
      {look.hat && !wearsVeil ? <Hat /> : null}
      {wearsVeil ? <Veil /> : null}
    </g>
  )
}

/** A face on its own, for a row, a card or a speech bubble. Decorative: the name is always written beside it. */
export function FacePicture({ size, ...face }: FaceProps & { size: number }) {
  return (
    <svg viewBox="0 0 66 70" width={size} height={size * 70 / 66} aria-hidden="true" className="block shrink-0">
      <g transform="translate(33 41) scale(1.1)"><Face {...face} /></g>
    </svg>
  )
}

/** A face at a place in a bigger picture. */
export function FacePlaced({ x, y, scale, ...face }: FaceProps & { x: number, y: number, scale: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}><Face {...face} /></g>
}
