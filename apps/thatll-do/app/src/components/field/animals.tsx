import type { DogId } from '@ld/thatll-do-core'
import { COATS, PAINT, WOOL } from '@/config/theme.config'
import { DOG_SHADOW, dogShape, sheepShape } from './shapes'

/** One sheep, for a small picture on a screen. `angle` is in degrees, 0 facing right. */
export function SheepMark({ kind, x, y, angle = 0, size = 1, shadow = PAINT.shadow }: { kind: number, x: number, y: number, angle?: number, size?: number, shadow?: string }) {
  const { blobs, horns } = sheepShape(kind, angle * Math.PI / 180, { edge: 1.1 / size, shadow })
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      {blobs.map(({ x: cx, y: cy, r, fill }) => <circle key={`${cx} ${cy} ${r}`} cx={cx} cy={cy} r={r} fill={fill} />)}
      {horns.map(({ from, to }) => <path key={from.join(' ')} d={`M${from.join(' ')}L${to.join(' ')}`} stroke={WOOL.horn} strokeWidth={3} strokeLinecap="round" />)}
    </g>
  )
}

/** One dog, facing up unless it is turned. */
export function DogMark({ dog, x, y, angle = 0, size = 1, shadow = PAINT.shadow }: { dog: DogId, x: number, y: number, angle?: number, size?: number, shadow?: string }) {
  const coat = COATS[dog]
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${size})`}>
      <ellipse cx={DOG_SHADOW.x} cy={DOG_SHADOW.y} rx={DOG_SHADOW.rx} ry={DOG_SHADOW.ry} fill={shadow} />
      {dogShape().map(({ path, colour, isStroke }) => isStroke
        ? <path key={path} d={path} fill="none" stroke={coat[colour]} strokeWidth={7} strokeLinecap="round" />
        : <path key={path} d={path} fill={coat[colour]} />)}
    </g>
  )
}
