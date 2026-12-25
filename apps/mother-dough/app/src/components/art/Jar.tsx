import type { LookId, Mood } from '@ld/mother-dough-core'
import { Around, Cover } from './Cover'
import { Face } from './Face'
import { bubblesIn, doughPath, FACES, fitLabel, isOverTheTop, LABEL, placeFace, topOf, VIEW } from './jar-shape'

const GLASS = 'M-72 14H72V196Q72 214 54 214H-54Q-72 214 -72 196Z'
/** Out over the rim and down the sides. */
const SPILLING = 'M-70 24Q-60 -34 0 -36Q62 -34 72 22L78 60Q82 72 74 74Q66 72 66 56L62 30H-62L-68 70Q-72 84 -80 80Q-88 74 -82 56Z'

const DOUGH: Partial<Record<Mood | 'fridge', string>> = { hungry: 'fill-dough-hungry', neglected: 'fill-dough-neglected' }

interface JarProps {
  look: LookId
  /** From the rules: 1 is the red line, 2 is over the top. */
  level: number
  mood: Mood | 'fridge'
  /** What's written on the label. Nothing for a jar that has its name beside it. */
  name?: string
  /** Bubbles that move, for the one jar a screen is about. */
  isLively?: boolean
  className?: string
}

/** A starter in his jar. A picture only: whatever draws it says in words how he is. */
export function Jar({ look, level, mood, name, isLively = false, className = '' }: JarProps) {
  const top = topOf(level)
  const isSpilling = isOverTheTop(level)
  const dough = DOUGH[mood] ?? 'fill-dough'
  const isAsleep = mood === 'justFed' || mood === 'fridge'
  const isBubbling = isLively && (mood === 'rising' || mood === 'doubled')

  return (
    <svg viewBox={VIEW} className={`block overflow-visible ${className}`} preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <path d={GLASS} className="fill-white" opacity=".62" />
      <g className={isLively && isAsleep ? 'breathing' : undefined}>
        <path d={doughPath(top)} className={dough} />
        {isSpilling ? <path d={SPILLING} className={dough} /> : null}
        {bubblesIn(top).map(({ x, y, r }, place) => (
          <circle key={x} cx={x} cy={y} r={r} opacity=".6" className={`fill-white ${isBubbling ? 'bubble' : ''}`} style={isBubbling ? { animationDelay: `${place * -0.7}s` } : undefined} />
        ))}
        {isSpilling
          ? (
              <>
                <circle cx="-34" cy="-6" r="7" className="fill-white" opacity=".6" />
                <circle cx="30" cy="-14" r="6" className="fill-white" opacity=".6" />
              </>
            )
          : null}
        <Face expression={FACES[mood]} {...placeFace(top, Boolean(name))} />
      </g>
      {/* A faint edge outside the white one, or the glass goes missing on a white card. */}
      <path d={GLASS} className="stroke-crust" strokeWidth="11" opacity=".13" fill="none" />
      <path d={GLASS} className="stroke-white" strokeWidth="7" fill="none" />
      <path d="M-56 34V120" className="stroke-white" strokeWidth="7" strokeLinecap="round" opacity=".9" />
      <path d="M50 117.5H72" className="stroke-jam" strokeWidth="5" />
      <Around look={look} />
      {isSpilling ? null : <Cover look={look} />}
      {name ? <Label name={name} /> : null}
    </svg>
  )
}

function Label({ name }: { name: string }) {
  const { width, size } = fitLabel(name)
  return (
    <>
      <rect x={-width / 2} y={LABEL.y} width={width} height={LABEL.height} rx="5" className="fill-white stroke-crust" strokeWidth="2.5" />
      <text y={LABEL.y + LABEL.height / 2 + size * 0.35} textAnchor="middle" fontSize={size} className="fill-crust font-display font-bold">{name}</text>
    </>
  )
}
