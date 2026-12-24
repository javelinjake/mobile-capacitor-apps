import type { Picture } from '@ld/half-time-core'
import { DayPicture } from '@/components/pictures/DayPicture'

/** Where each picture floats, on a board 390 wide and 320 high. */
const PLACES: { picture: Picture, x: number, y: number, size: number }[] = [
  { picture: 'pudding', x: 28, y: 84, size: 90 },
  { picture: 'storm', x: 262, y: 64, size: 99 },
  { picture: 'snowflake', x: 148, y: 34, size: 78 },
  { picture: 'crown', x: 52, y: 204, size: 81 },
  { picture: 'windmill', x: 262, y: 196, size: 84 },
  { picture: 'firework', x: 156, y: 152, size: 87 },
]

/** Six of the days still to come, on the night sky. */
export function SixDays() {
  return (
    <svg viewBox="0 0 390 320" role="img" aria-label="Six of the days: Christmas dinner, the storm, the big freeze, a royal wedding, a windy Sunday and New Year’s Eve" className="mx-auto block h-full max-w-full text-white">
      {PLACES.map(({ picture, x, y, size }) => <DayPicture key={picture} picture={picture} x={x} y={y} width={size} height={size} />)}
    </svg>
  )
}
