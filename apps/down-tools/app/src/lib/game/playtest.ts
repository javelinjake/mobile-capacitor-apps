import type { DigState } from '@ld/down-tools-core'
import { BALANCE, courseCount, CREW_IDS, daveAt, siteOf, startCourse, steadyPower, workOf } from '@ld/down-tools-core'

/** About how long one layer takes the crew it hands out. */
const LAYER_SECONDS = 20
const ENOUGH = 2000

/**
 * Playtest builds and tests only: the game as it would be `course` layers down, with a crew and tools that can about
 * manage it, so any part of the hole can be looked at without digging to it.
 */
export function atCourse(dig: DigState, course: number): DigState {
  const at = Math.min(courseCount(dig, BALANCE) - 1, Math.max(0, course))
  const from = startCourse(dig, BALANCE)
  let dave = dig.dave
  while (daveAt(BALANCE, dave, from) < at)
    dave++
  // One more of them for each stretch of the way down, and then levels all round until they can manage.
  const hired = CREW_IDS.slice(0, Math.min(CREW_IDS.length, Math.floor(at / 42) + (at > 6 ? 1 : 0)))
  let state: DigState = { ...dig, course: at, worn: 0, dave, deepest: Math.max(dig.deepest, at), gear: { ...dig.gear, bucket: Math.max(dig.gear.bucket, Math.floor(at / 6)) } }
  const work = workOf(BALANCE, siteOf(dig), at)
  for (let level = 1; level < ENOUGH && steadyPower(state, BALANCE) * LAYER_SECONDS < work; level++) {
    const crew = { ...state.crew }
    for (const id of hired)
      crew[id] = Math.max(crew[id], level)
    state = { ...state, crew, gear: { ...state.gear, tool: Math.max(state.gear.tool, level) } }
  }
  return state
}

/** A couple of layers from the other side. */
export function nearlyThrough(dig: DigState): DigState {
  return atCourse(dig, courseCount(dig, BALANCE) - 2)
}
