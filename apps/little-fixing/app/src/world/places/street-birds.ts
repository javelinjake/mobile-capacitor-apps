import type { Moment, Sprite } from './types'
import { paintNest, paintPigeon } from '../art/street/birds'
import { paintGull } from '../art/street/sign'
import { takeTurns } from './types'

/** The birds of the high street, who were here first. */

interface Spot { x: number, y: number }
/** Its middle and its feet, in art pixels: on the ground, and wherever it goes to wait for you to leave. */
interface Pigeon { name: string, ground: Spot, perch: Spot }

/** After crumbs by the café table. They sit it out on the street lamps. */
const PIGEONS: Pigeon[] = [
  { name: 'pigeon-table', ground: { x: 250, y: 188 }, perch: { x: 328, y: 163 } },
  { name: 'pigeon-board', ground: { x: 198, y: 194 }, perch: { x: 120, y: 163 } },
]

/** How near you can get, in art pixels, and how long it takes to go up and to come down. */
const NEAR = 34
const FLIGHT = 0.7
/** Seconds it waits up there after you have gone. */
const SULKS = 2.5

export interface Perched {
  /** 0 on the ground, 1 on its perch. */
  up: number
  isFlying: boolean
}

/** One pigeon's mind. It goes up when you come near, and comes back down when it has thought about it. */
export function createPigeon({ ground }: Pick<Pigeon, 'ground'>) {
  let isUp = false
  let since = Number.NEGATIVE_INFINITY
  let last = Number.NEGATIVE_INFINITY
  return ({ now, isCalm, you }: Pick<Moment, 'now' | 'isCalm' | 'you'>): Perched => {
    if (now < last) {
      isUp = false
      since = Number.NEGATIVE_INFINITY
    }
    last = now
    if (isCalm)
      return { up: 0, isFlying: false }
    const isNear = Math.hypot(you.x * 16 + 8 - ground.x, you.y * 16 + 14 - ground.y) < NEAR
    const isStill = now - since >= FLIGHT
    if (isStill && isNear !== isUp && (isNear || now - since > SULKS)) {
      isUp = isNear
      since = now
    }
    const along = Math.min(1, (now - since) / FLIGHT)
    return { up: isUp ? along : 1 - along, isFlying: along < 1 }
  }
}

function pigeonSprite({ name, ground, perch }: Pigeon, index: number): Sprite {
  const mind = createPigeon({ ground })
  return {
    name,
    sheet: 'pigeon',
    x: ground.x - 6,
    feet: ground.y,
    looks: { stands: () => paintPigeon('stands'), pecks: () => paintPigeon('pecks'), flaps: () => paintPigeon('flaps'), glides: () => paintPigeon('glides') },
    now: (moment) => {
      // In bed by dark, wherever that is.
      if (moment.lamps > 0.6)
        return null
      const { up, isFlying } = mind(moment)
      if (isFlying)
        return takeTurns(moment, 2, 0.09) === 0 ? 'flaps' : 'glides'
      return up === 0 && [1, 2, 4].includes(takeTurns({ ...moment, now: moment.now + index * 1.3 }, 7, 0.4)) ? 'pecks' : 'stands'
    },
    at: (moment) => {
      const { up } = mind(moment)
      const hop = Math.sin(up * Math.PI) * 14
      return { x: Math.round((perch.x - ground.x) * up), y: Math.round((perch.y - ground.y) * up - hop) }
    },
  }
}

/** Where the nest is once the tram has somewhere to be: on top of the stop, which is not going anywhere. */
const NEST = { x: 494, feet: 288.1, up: -41 }
const HATCHES_AFTER = 3

const nest: Sprite = {
  name: 'nest',
  x: NEST.x,
  feet: NEST.feet,
  looks: { sitting: () => paintNest('sitting'), looking: () => paintNest('looking'), chicks: () => paintNest('chicks'), cheeping: () => paintNest('cheeping') },
  now: (moment) => {
    const mended = moment.save.fitted['tram-lever']
    if (!mended)
      return null
    const turn = takeTurns(moment, 5, 0.8)
    if (moment.save.day - mended.day < HATCHES_AFTER)
      return turn === 3 ? 'looking' : 'sitting'
    return turn === 1 || turn === 3 ? 'cheeping' : 'chicks'
  },
  at: () => ({ x: 0, y: NEST.up }),
}

const gullLooks = { left: () => paintGull(0), right: () => paintGull(1) }

export const birds: Sprite[] = [
  ...PIGEONS.map(pigeonSprite),
  nest,
  { name: 'sign-gull', sheet: 'gull', x: 380, feet: 89, layer: 'over', looks: gullLooks, now: moment => ['left', 'left', 'right'][takeTurns(moment, 3, 1.7)]! },
  // On the bin, and not sharing.
  { name: 'bin-gull', sheet: 'gull', x: 353, feet: 319.1, looks: gullLooks, now: moment => ['right', 'left', 'left', 'left'][takeTurns(moment, 4, 1.3)]!, at: () => ({ x: 0, y: -18 }) },
  // One with nothing on its mind, by the edge of the sea.
  { name: 'beach-gull', sheet: 'gull', x: 262, feet: 362, looks: gullLooks, now: moment => ['right', 'right', 'right', 'left', 'right'][takeTurns(moment, 5, 1.1)]!, at: moment => ({ x: [0, 0, 6, 6, 3][takeTurns(moment, 5, 1.1)]!, y: 0 }) },
]
