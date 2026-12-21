import type { GameConfig, ProjectId } from '@ld/pixel-pitch-core'
import type { Box, Strip } from '../lib/stadium-stands'
import { leagueLabel } from '@ld/pixel-pitch-core'
import { cornerBoxes, cornerRows, DARK, HAZARD, standStrips, STEEL } from '../lib/stadium-stands'
import { HERITAGE, StadiumDecor } from './StadiumDecor'

/** How long the building-site scene lasts, from the tap: the screen stops passing `building` after this. */
export const PP_BUILD_MS = 2600

/**
 * The building site on one stand, big enough to read on a phone: hazard-striped scaffold where the new row of seats
 * goes, a tower crane beside the stand with its jib along it and the hook going back and forth over the seats, and a
 * digger at work on the pitch edge in front. `index` is the stand (north, south, east, west); `row` is the new row.
 */
function BuildingSite({ index, row }: { index: number, row: Box }) {
  const across = index < 2
  const shuttle = across ? 'pp-shuttle-x' : 'pp-shuttle-y'
  // The jib runs along the outer edge of the picture behind the stand; the tower stands at the jib's near end.
  const edge = [1, 46, 62, 1][index]
  const jib: Box = across ? { x: 4, y: edge, w: 30, h: 1 } : { x: edge, y: 6, w: 1, h: 26 }
  const tower: Box = across
    ? { x: 4, y: Math.min(edge, row.y), w: 2, h: Math.abs(row.y - edge) + 1 }
    : { x: Math.min(edge, row.x), y: 6, w: Math.abs(row.x - edge) + 1, h: 2 }
  // The hook's cable, from the jib down to the seats, starting part way along.
  const cable: Box = across
    ? { x: 16, y: Math.min(edge, row.y) + 1, w: 0.5, h: Math.max(0.5, Math.abs(row.y - edge) - 1) }
    : { x: Math.min(edge, row.x) + 1, y: 14, w: Math.max(0.5, Math.abs(row.x - edge) - 1), h: 0.5 }
  const block: Box = across ? { x: 15.25, y: row.y - (index === 0 ? 1 : -1), w: 2, h: 1 } : { x: row.x - (index === 2 ? -1 : 1), y: 13.25, w: 1, h: 2 }
  const digger = [{ x: 36, y: 11 }, { x: 36, y: 34 }, { x: 45, y: 26 }, { x: 13, y: 26 }][index]
  const cells = Math.max(row.w, row.h)
  return (
    <g style={{ animation: 'pp-site 2600ms ease-in-out forwards' }} aria-hidden="true">
      {/* Scaffold: yellow and dark, blinking, the length of the stand. */}
      <rect x={row.x} y={row.y} width={row.w} height={row.h} fill={DARK} />
      <g style={{ animation: 'pp-blink 520ms steps(1) infinite' }}>
        {Array.from({ length: Math.ceil(cells / 2) }, (_, at) => (
          <rect key={at} x={across ? row.x + at * 2 : row.x} y={across ? row.y : row.y + at * 2} width={across ? 1 : row.w} height={across ? row.h : 1} fill={HAZARD} />
        ))}
      </g>
      {/* The tower crane: a latticed tower, the jib, a counterweight, and the hook travelling along. */}
      <rect x={tower.x} y={tower.y} width={tower.w} height={tower.h} fill={HAZARD} stroke={DARK} strokeWidth={0.3} />
      <rect x={jib.x} y={jib.y} width={jib.w} height={jib.h} fill={HAZARD} stroke={DARK} strokeWidth={0.2} />
      <rect x={across ? jib.x - 0.5 : jib.x} y={across ? jib.y : jib.y - 0.5} width={across ? 2 : 1} height={across ? 1 : 2} fill={STEEL} />
      <g style={{ animation: `${shuttle} 1300ms ease-in-out infinite` }}>
        <rect x={cable.x} y={cable.y} width={cable.w} height={cable.h} fill={DARK} />
        <rect x={block.x} y={block.y} width={block.w} height={block.h} fill={STEEL} stroke={DARK} strokeWidth={0.2} />
      </g>
      {/* A digger on the pitch edge: tracks, a yellow body, a cab with a window, and its arm and bucket. */}
      <g style={{ animation: `${shuttle} 1700ms ease-in-out infinite reverse` }}>
        <rect x={digger.x} y={digger.y + 3} width={6} height={1} fill={DARK} />
        <rect x={digger.x} y={digger.y} width={6} height={3} fill={HAZARD} stroke={DARK} strokeWidth={0.25} />
        <rect x={digger.x + 3.5} y={digger.y + 0.5} width={1.5} height={1.5} fill="#7fd3f7" />
        <rect x={digger.x - 3} y={digger.y + 0.5} width={3} height={0.75} fill={HAZARD} stroke={DARK} strokeWidth={0.2} />
        <rect x={digger.x - 4} y={digger.y + 0.5} width={1.25} height={2} fill={STEEL} />
      </g>
    </g>
  )
}

/** Which way a stand faces the pitch, and how long its side of the pitch is. North and south run along the pitch. */
const SIDES = [{ along: 40 }, { along: 40 }, { along: 28 }, { along: 28 }] as const

/** The four corners of the ground: the two stands each joins (north, south, east, west) and which way it opens. */
const CORNERS = [
  { stands: [0, 3], cx: 12, cy: 10, sx: -1, sy: -1 },
  { stands: [0, 2], cx: 52, cy: 10, sx: 1, sy: -1 },
  { stands: [1, 3], cx: 12, cy: 38, sx: -1, sy: 1 },
  { stands: [1, 2], cx: 52, cy: 38, sx: 1, sy: 1 },
] as const

/** A stand's strip on the picture. Row `d` is where the old one-row-a-level drawing put row `d`. */
function place(index: number, { a, d, len, thick }: Strip): Box {
  if (index === 0)
    return { x: 12 + a, y: 10 - d - thick, w: len, h: thick }
  if (index === 1)
    return { x: 12 + a, y: 38 + d, w: len, h: thick }
  if (index === 2)
    return { x: 52 + d, y: 10 + a, w: thick, h: len }
  return { x: 12 - d - thick, y: 10 + a, w: thick, h: len }
}

/**
 * The ground from above, drawn in pixels: the pitch with its markings and goals, a stand on each side drawn for its
 * level (`standStrips`), and what the club's league brings around it: trees in the Park League, floodlights from the
 * Floodlit League, and a ring of colour in the Stadium and Grand Leagues. `stands` are the levels in `stadium.stands`
 * order: north, south, east, west.
 */
export function StadiumPicture({ stands, tier, config, kit, scale = 3, pitch, banner, building, decor = [] }: { stands: readonly number[], tier: number, config: Pick<GameConfig, 'stadium' | 'league'>, kit: readonly [string, string], scale?: number, pitch?: { id: string, colours: readonly string[] }, banner?: { colours: readonly string[] }, building?: { index: number, built: boolean }, decor?: readonly ProjectId[] }) {
  const W = 64
  const H = 48
  const level = leagueLabel(tier, config).id
  const levelOf = (index: number) => Math.min(7, stands[index] ?? 0)
  // Where the building site goes: the row a one-row-a-level stand would add next.
  const PLACES: Array<(row: number) => Box> = [0, 1, 2, 3].map(index => (row: number) => place(index, { a: 0, d: row, len: SIDES[index]!.along, thick: 1, fill: '', key: '' }))
  // While a stand is being built and the server has said yes, the new stand fades in once the site clears.
  const stand = (index: number) => {
    const fresh = building?.built && building.index === index
    return (
      <g key={index} style={fresh ? { animation: 'pp-built-row 2600ms ease-out both' } : undefined}>
        {standStrips(levelOf(index), SIDES[index]!.along, kit).map((strip) => {
          const at = place(index, strip)
          return <rect key={strip.key} x={at.x} y={at.y} width={at.w} height={at.h} fill={strip.fill} />
        })}
      </g>
    )
  }
  // Each corner is built up to the smaller of its two stands, and grows with the stand being built.
  const corner = (at: number) => {
    const { stands: pair, ...where } = CORNERS[at]
    const fresh = building?.built && (pair as readonly number[]).includes(building.index)
    return (
      <g key={`corner-${at}`} style={fresh ? { animation: 'pp-built-row 2600ms ease-out both' } : undefined}>
        {cornerRows(levelOf(pair[0]), levelOf(pair[1]), kit).flatMap(row => cornerBoxes(where, row).map(box => (
          <rect key={`${row.key}-${box.x}-${box.y}`} x={box.x} y={box.y} width={box.w} height={box.h} fill={row.fill} />
        )))}
      </g>
    )
  }
  const site = (() => {
    if (!building || !PLACES[building.index])
      return null
    const index = building.index
    const row = Math.min(6, Math.max(0, levelOf(index) - (building.built ? 1 : 0)))
    return <BuildingSite index={index} row={PLACES[index]!(row)} />
  })()
  const line = '#f4f4f4'
  const heritage = decor.includes('heritage')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W * scale} height={H * scale} shapeRendering="crispEdges" className="block max-w-full" role="img" aria-label={`The stadium: ${config.stadium.stands.map((stand, index) => `${stand.name} ${stands[index] ?? 0}`).join(', ')}`}>
      <rect width={W} height={H} fill={heritage ? HERITAGE.ground : level === 'park' ? '#2f7a37' : '#1b1f3b'} />
      {heritage || level !== 'park' ? <rect x={1} y={1} width={W - 2} height={H - 2} fill="none" stroke={heritage ? HERITAGE.edge : level === 'floodlit' ? '#3a3f72' : kit[0]} /> : null}
      {/* The pitch. */}
      <rect x={12} y={10} width={40} height={28} fill={pitch?.colours[0] ?? '#3fa34d'} />
      {pitch?.id === 'pitch-checks'
        ? Array.from({ length: 8 * 6 }, (_, cell) => ((cell % 8) + Math.floor(cell / 8)) % 2 === 0 ? <rect key={cell} x={12 + (cell % 8) * 5} y={10 + Math.floor(cell / 8) * 28 / 6} width={5} height={28 / 6} fill={pitch.colours[1]} /> : null)
        : (pitch?.id === 'pitch-wide' ? [0, 1] : [0, 1, 2, 3]).map(stripe => <rect key={stripe} x={12 + stripe * (pitch?.id === 'pitch-wide' ? 20 : 10)} y={10} width={pitch?.id === 'pitch-wide' ? 10 : 5} height={28} fill={pitch?.colours[1] ?? '#379445'} />)}
      <PitchMarkings line={line} />
      {/* A stand on each side, then the corners joining them. */}
      {[2, 3, 0, 1].map(stand)}
      {[0, 1, 2, 3].map(corner)}
      {/* A banner across the front of the North Stand: the club's colours, or a bought one's. */}
      {banner && levelOf(0) > 0 ? <rect x={20} y={9} width={24} height={1} fill={banner.colours[0] ?? kit[0]} stroke={banner.colours[1] ?? kit[1]} strokeWidth={0.25} /> : null}
      {/* The goals, standing in front of the end stands. */}
      {[11.25, 52].map(x => <rect key={x} x={x} y={22.5} width={0.75} height={3} fill={line} stroke={DARK} strokeWidth={0.15} />)}
      {/* Trees round a park pitch, clear of the corners of the ground; floodlights once the club plays under them. */}
      {level === 'park'
        ? [[1, 1], [60, 1], [1, 44], [60, 44]].map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width={3} height={3} fill="#1e5a26" />)
        : [[2, 2], [60, 2], [2, 44], [60, 44]].map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width={2} height={2} fill="#ffd23f" />)}
      <StadiumDecor decor={decor} kit={kit} />
      {site}
    </svg>
  )
}

/**
 * A full set of pitch markings on the 40 × 28 pitch (a 105 × 68 m pitch, near enough): the touchlines, the halfway
 * line, the centre circle and spot, and at each end the penalty area (18-yard box), the goal area (6-yard box), the
 * penalty spot and the arc.
 */
function PitchMarkings({ line }: { line: string }) {
  const w = 0.5
  return (
    <g aria-hidden="true">
      <rect x={12} y={10} width={40} height={28} fill="none" stroke={line} strokeWidth={w} />
      <rect x={31.75} y={10} width={w} height={28} fill={line} />
      <circle cx={32} cy={24} r={4} fill="none" stroke={line} strokeWidth={w} shapeRendering="geometricPrecision" />
      <rect x={31.5} y={23.5} width={1} height={1} fill={line} />
      {[{ x: 12, dir: 1 }, { x: 52, dir: -1 }].map(({ x, dir }) => {
        const box = dir === 1 ? x : x - 6
        const six = dir === 1 ? x : x - 2
        const spot = x + dir * 4.25
        return (
          <g key={x}>
            <rect x={box} y={16} width={6} height={16} fill="none" stroke={line} strokeWidth={w} />
            <rect x={six} y={20} width={2} height={8} fill="none" stroke={line} strokeWidth={w} />
            <rect x={spot - 0.5} y={23.5} width={1} height={1} fill={line} />
            <path d={`M${x + dir * 6} 21.6A3.5 3.5 0 0 ${dir === 1 ? 1 : 0} ${x + dir * 6} 26.4`} fill="none" stroke={line} strokeWidth={w} shapeRendering="geometricPrecision" />
          </g>
        )
      })}
    </g>
  )
}
