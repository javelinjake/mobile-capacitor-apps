import type { Feature, Wedding } from '@ld/not-next-to-keith-core'
import { FEATURE_IDS } from '@ld/not-next-to-keith-core'
import { ROOM } from '../faces/palette'
import { FeaturePicture } from './FeaturePicture'
import { chairNumbers, featurePlace, MIDDLE, plateAt, TABLE_RADIUS } from './geometry'

const FLOWERS = [
  { x: 11, y: 0, colour: ROOM.coral },
  { x: 5.5, y: 9.5, colour: ROOM.blush },
  { x: -5.5, y: 9.5, colour: ROOM.coral },
  { x: -11, y: 0, colour: ROOM.white },
  { x: -5.5, y: -9.5, colour: ROOM.coral },
  { x: 5.5, y: -9.5, colour: ROOM.blush },
] as const

function Flowers() {
  return (
    <g transform={`translate(${MIDDLE.x} ${MIDDLE.y})`}>
      <circle r="19" fill={ROOM.marquee} />
      {FLOWERS.map(({ x, y, colour }) => <circle key={`${x},${y}`} cx={x} cy={y} r="7" fill={colour} />)}
      <circle r="6" fill={ROOM.candle} />
    </g>
  )
}

/** The round table: its cloth, a plate for everyone and the flowers. */
export function TableTop({ seats }: { seats: number }) {
  return (
    <g>
      <circle cx={MIDDLE.x} cy={MIDDLE.y + 8} r={TABLE_RADIUS} fill={ROOM.shadow} />
      <circle cx={MIDDLE.x} cy={MIDDLE.y} r={TABLE_RADIUS} fill={ROOM.tablecloth} />
      <circle cx={MIDDLE.x} cy={MIDDLE.y} r="70" fill="none" stroke={ROOM.blush} strokeWidth="3" />
      {chairNumbers(seats).map((chair) => {
        const { x, y } = plateAt(chair, seats)
        return (
          <g key={chair}>
            <circle cx={x} cy={y} r="13" fill={ROOM.white} stroke={ROOM.plateRim} strokeWidth="2" />
            <circle cx={x} cy={y} r="7" fill={ROOM.plate} />
          </g>
        )
      })}
      <Flowers />
    </g>
  )
}

/** The cake, the kitchen, the speaker and the door, each with an arc behind the chairs it is near. */
export function RoomFeatures({ wedding, named = true }: { wedding: Pick<Wedding, 'features' | 'seats'>, named?: boolean }) {
  const here = FEATURE_IDS.filter((feature: Feature) => (wedding.features[feature] ?? []).length > 0)
  return here.map((feature) => {
    const { arc, icon } = featurePlace(wedding.features[feature]!, wedding.seats)
    return (
      <g key={feature}>
        <path d={arc} fill="none" stroke={ROOM.blush} strokeWidth="5" strokeLinecap="round" />
        <FeaturePicture feature={feature} at={icon} named={named} />
      </g>
    )
  })
}
