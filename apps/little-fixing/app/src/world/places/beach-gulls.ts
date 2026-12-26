import type { Sprite } from './types'
import { paintFlyingGull } from '../art/beach/things'
import { paintGull } from '../art/street/sign'
import { createPigeon } from './street-birds'
import { takeTurns } from './types'

/** The gulls on the beach. They will let you think you are going to get near one. */

interface Spot { x: number, y: number }
interface Gull { name: string, ground: Spot, perch: Spot }

const GULLS: Gull[] = [
  { name: 'gull-by-the-sea', ground: { x: 118, y: 178 }, perch: { x: 212, y: 128 } },
  { name: 'gull-with-a-chip', ground: { x: 352, y: 172 }, perch: { x: 436, y: 128 } },
  { name: 'gull-by-the-dinghy', ground: { x: 478, y: 168 }, perch: { x: 652, y: 100 } },
]

export const gulls: Sprite[] = GULLS.map(({ name, ground, perch }, index) => {
  const mind = createPigeon({ ground })
  return {
    name,
    sheet: 'beach-gull',
    x: ground.x - 6,
    feet: ground.y,
    looks: { 'left': () => paintGull(0), 'right': () => paintGull(1), 'wings-up': () => paintFlyingGull(0), 'wings-down': () => paintFlyingGull(1) },
    now: (moment) => {
      if (moment.lamps > 0.8)
        return null
      if (mind(moment).isFlying)
        return takeTurns(moment, 2, 0.12) === 0 ? 'wings-up' : 'wings-down'
      return ['left', 'left', 'right', 'left', 'right'][takeTurns({ ...moment, now: moment.now + index * 2.1 }, 5, 1.2)]!
    },
    at: (moment) => {
      const { up } = mind(moment)
      return { x: Math.round((perch.x - ground.x) * up), y: Math.round((perch.y - ground.y) * up - Math.sin(up * Math.PI) * 18) }
    },
  }
})
