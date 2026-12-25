import type { CarId } from '@ld/two-point-two-core'
import type { Ref } from 'react'
import { PitRoad, PitWall } from '@/components/car/Car'
import { Wheel } from '@/components/car/Wheel'
import { hexagon } from '@/components/car/wheel-parts'
import { CLOSE_UPS } from './closeups'

/** Where the wheel being changed is, up on the jack, and how big. The road is at `road`. */
export const SCENE = { width: 390, height: 620, wheel: { x: 195, y: 404, radius: 140 }, road: 560, lift: 16 } as const
const { wheel, road } = SCENE

const FAR = wheel.radius * 1.12
const ARC = `M${-FAR} 0A${FAR} ${FAR} 0 0 1 ${-FAR * Math.SQRT1_2} ${-FAR * Math.SQRT1_2}`

/**
 * The wheel, close up, and the car round it. Nothing in it is drawn by React after the first time: `createDrawing` moves
 * the parts named by `data-part` every frame. It keeps its shape whatever the screen, and the wall and road carry on past
 * its edges.
 */
export function Scene({ ref, car }: { ref: Ref<SVGSVGElement>, car: CarId }) {
  return (
    <svg ref={ref} viewBox={`0 0 ${SCENE.width} ${SCENE.height}`} preserveAspectRatio="xMidYMax meet" overflow="visible" aria-hidden="true" className="absolute inset-0 h-full w-full">
      <g data-part="shaker">
        <PitWall from={-600} to={1000} height={road} />
        <PitRoad from={-600} to={1000} y={road} depth={400} />
        <g data-part="car">
          <path data-part="jack" d={`M-34 474H26L44 ${road}H-52Z`} className="fill-pink stroke-tar" strokeWidth="6" strokeLinejoin="round" />
          <g data-part="body">
            {CLOSE_UPS[car]}
            <g transform={`translate(${wheel.x} ${wheel.y})`}>
              <circle r="66" className="fill-rim stroke-tar" strokeWidth="6" />
              <circle r="44" className="fill-worn" />
              <circle r="33.6" className="fill-hub" />
              <path d={hexagon(13)} className="fill-spoke" />
            </g>
          </g>
          <g transform="translate(430 464)"><Wheel radius={96} nut="grey" /></g>
        </g>
        <g data-part="old"><Wheel radius={wheel.radius} isWorn nut="lime" /></g>
        <g data-part="new"><Wheel radius={wheel.radius} nut="pink" /></g>
        <g data-part="arcs">{[0, 120, 240].map(turn => <path key={turn} transform={`rotate(${turn})`} d={ARC} className="stroke-tar" strokeWidth="7" fill="none" strokeLinecap="round" />)}</g>
      </g>
    </svg>
  )
}
