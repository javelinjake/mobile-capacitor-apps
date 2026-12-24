import type { Feature } from '@ld/not-next-to-keith-core'
import type { ReactElement } from 'react'
import type { Point } from './geometry'
import { FEATURE_NAMES } from '@ld/not-next-to-keith-core'
import { PROPS, ROOM } from '../faces/palette'
import { BOARD } from './geometry'

function Cake() {
  return (
    <g transform="translate(0 4) scale(0.52)">
      <rect x="-24" y="-2" width="48" height="24" rx="4" fill={ROOM.blush} />
      <rect x="-17" y="-20" width="34" height="19" rx="4" fill={ROOM.white} />
      <path d="M-24 6Q-18 12 -12 6T0 6T12 6T24 6" fill="none" stroke={ROOM.white} strokeWidth="4" />
      <circle cy="-26" r="6" fill={ROOM.coral} />
      <path d="M-32 24H32" stroke={PROPS.cakeStand} strokeWidth="5" strokeLinecap="round" />
    </g>
  )
}

function Speaker() {
  return (
    <g transform="translate(-2 1) scale(0.56)">
      <rect x="-17" y="-28" width="34" height="54" rx="5" fill={PROPS.speaker} />
      <circle cy="8" r="11" fill={PROPS.speakerCone} />
      <circle cy="8" r="5" fill={PROPS.speaker} />
      <circle cy="-15" r="6" fill={PROPS.speakerCone} />
      <path d="M24 -12q8 12 0 24M32 -18q12 18 0 36" fill="none" stroke={ROOM.candle} strokeWidth="4" strokeLinecap="round" />
    </g>
  )
}

/** The swing door a chef comes out of, with a round window. */
function Kitchen() {
  return (
    <g transform="translate(0 1) scale(0.56)">
      <rect x="-22" y="-28" width="44" height="54" rx="4" fill={PROPS.wood} />
      <circle cy="-10" r="10" fill={ROOM.mint} stroke={PROPS.darkWood} strokeWidth="4" />
      <circle cx="14" cy="6" r="3" fill={PROPS.darkWood} />
      <path d="M-30 26H30" stroke={PROPS.darkWood} strokeWidth="5" strokeLinecap="round" />
    </g>
  )
}

/** The way out: a door standing open, with a green sign over it. */
function Door() {
  return (
    <g transform="translate(0 1) scale(0.56)">
      <rect x="-20" y="-31" width="40" height="11" rx="3" fill={PROPS.exitSign} />
      <rect x="-17" y="-16" width="34" height="42" fill={PROPS.speaker} />
      <path d="M-17 -16L8 -10V32L-17 26Z" fill={PROPS.wood} />
      <circle cx="2" cy="11" r="3" fill={PROPS.darkWood} />
      <path d="M-30 26H-17M17 26H30" stroke={PROPS.darkWood} strokeWidth="5" strokeLinecap="round" />
    </g>
  )
}

const PICTURES: Record<Feature, () => ReactElement> = { cake: Cake, speaker: Speaker, kitchen: Kitchen, door: Door }

/** "Cake", from "the cake". */
function featureLabel(feature: Feature): string {
  const name = FEATURE_NAMES[feature].replace('the ', '')
  return name[0]!.toUpperCase() + name.slice(1)
}

function between(value: number, least: number, most: number): number {
  return Math.min(most, Math.max(least, value))
}

/** One thing in the room, in a white circle with its name under it. The name is kept on the picture at the edges. */
export function FeaturePicture({ feature, at, named }: { feature: Feature, at: Point, named: boolean }) {
  const Picture = PICTURES[feature]
  const label = featureLabel(feature)
  const width = label.length * 7.2 + 12
  const x = between(at.x, width / 2 + 2, BOARD.width - width / 2 - 2)
  return (
    <g>
      <g transform={`translate(${at.x} ${at.y})`}>
        <circle r="20" fill={ROOM.white} stroke={ROOM.blush} strokeWidth="4" />
        <Picture />
      </g>
      {named
        ? (
            <g transform={`translate(${x} ${Math.min(at.y + 25, BOARD.height - 9)})`}>
              <rect x={-width / 2} y="-8.5" width={width} height="17" rx="8.5" fill={ROOM.blush} />
              <text y="4.2" textAnchor="middle" fontWeight="700" fontSize="12" fill={ROOM.coralText}>{label}</text>
            </g>
          )
        : null}
    </g>
  )
}
