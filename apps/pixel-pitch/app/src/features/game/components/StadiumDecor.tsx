import type { ProjectId } from '@ld/pixel-pitch-core'
import { DARK } from '../lib/stadium-stands'

const GOLD = '#ffd23f'
const STONE = '#d8d2c0'

/** The heritage renovation repaints the ground round the stands: brick, with a gold edge. */
export const HERITAGE = { ground: '#5a2e22', edge: GOLD }

/**
 * The club projects on show, drawn round the ground in the stadium picture's 64 × 48 pixels: a supporters' banner on
 * the front of the East Stand behind the goal, a plaque at the north gates, flags along the outer wall, a trophy
 * cabinet at the south gates, a mural on the west wall, a Hall of Fame on the east wall and a monument by the south
 * west corner. The heritage renovation repaints the ground itself (`HERITAGE`). Cosmetic only.
 */
export function StadiumDecor({ decor, kit }: { decor: readonly ProjectId[], kit: readonly [string, string] }) {
  const on = new Set(decor)
  return (
    <g aria-hidden="true">
      {on.has('banner')
        ? Array.from({ length: 10 }, (_, at) => <rect key={`banner-${at}`} x={53} y={14 + at * 2} width={1} height={2} fill={at % 2 ? kit[1] : kit[0]} stroke={DARK} strokeWidth={0.15} />)
        : null}
      {on.has('plaque')
        ? (
            <g>
              <rect x={28} y={0.25} width={8} height={2} fill={DARK} />
              <rect x={28.5} y={0.6} width={7} height={1.3} fill={GOLD} />
            </g>
          )
        : null}
      {on.has('flags')
        ? [[18, 0], [44, 0], [18, 45.5], [44, 45.5], [24, 45.5], [38, 0]].map(([x, y], at) => (
            <g key={`flag-${x}-${y}`}>
              <rect x={x} y={y} width={0.4} height={2.5} fill={STONE} />
              <rect x={x! + 0.4} y={y} width={2} height={1.2} fill={at % 2 ? kit[1] : kit[0]} stroke={DARK} strokeWidth={0.1} />
            </g>
          ))
        : null}
      {on.has('cabinet')
        ? (
            <g>
              <rect x={29} y={45.75} width={6} height={2.25} fill={DARK} />
              <rect x={29.5} y={46.1} width={5} height={1.5} fill="#7fd3f7" />
              <rect x={31.5} y={46.3} width={1} height={1} fill={GOLD} />
            </g>
          )
        : null}
      {on.has('mural')
        ? Array.from({ length: 6 }, (_, at) => <rect key={`mural-${at}`} x={1.5} y={14 + at * 3.5} width={2.5} height={3.5} fill={[kit[0], kit[1], GOLD][at % 3]} stroke={DARK} strokeWidth={0.15} />)
        : null}
      {on.has('hallOfFame')
        ? (
            <g>
              <rect x={60} y={17} width={3.5} height={14} fill={STONE} stroke={DARK} strokeWidth={0.2} />
              {[19, 22, 25, 28].map(y => <rect key={`pillar-${y}`} x={60.5} y={y} width={2.5} height={0.6} fill={DARK} />)}
              <rect x={61.25} y={23.2} width={1} height={1.4} fill={GOLD} />
            </g>
          )
        : null}
      {on.has('monument')
        ? (
            <g>
              <rect x={8} y={47} width={4} height={1} fill={STONE} />
              <rect x={9.25} y={44} width={1.5} height={3} fill={GOLD} stroke={DARK} strokeWidth={0.15} />
              <rect x={9.5} y={43.25} width={1} height={0.75} fill={GOLD} />
            </g>
          )
        : null}
    </g>
  )
}
