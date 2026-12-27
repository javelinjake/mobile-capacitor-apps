import type { RobotOptions } from './robot-options'
import type { Session } from '@/game/session'
import { decodeSave, isDone, village, villages } from '@ld/little-fixing-core'
import { expect } from 'vitest'
import { createRobot } from './robot'

/** The last thing the story does, the morning after the light comes back. */
const THE_END = 'the-bolt'
/** The first morning of it. Both of the first two big days are over by then. */
const THIRD_WEEK = 15

/** Plays until the morning after the light comes back, and says how it went. If the robot gets stuck, so does this, with the last few things it did. */
export function playToTheEnd(session: Session, options: RobotOptions = {}) {
  const robot = createRobot(session, options)
  const { save, diary, visited, wanting, played } = robot
  const mended = () => village.parts.filter(({ id, pieces = 1 }) => (save().fitted[id]?.pieces ?? 0) >= pieces).length
  const mendedAway = () => village.extras.filter(({ id, set }) => villages.some(one => one.id === set) && isDone(village, save(), id)).length
  let leastCash = Number.POSITIVE_INFINITY
  let mostJobs = 0
  const parcels = new Set<string>()
  let inTwoWeeks = 0
  // The light never waits for a village, and nor does the last village stop because the light is on.
  const isFinished = () => save().seen.includes(THE_END) && (!options.goesDownTheLine || villages.every(({ id }) => save().seen.includes(`${id}-mended`)))
  for (let turn = 0; turn < 6000 && !isFinished() && save().day < 60; turn++) {
    try {
      robot.doSomething()
    }
    catch (error) {
      throw new Error(`${(error as Error).message}\n${mended()} mended, buying ${wanting().join()}\n${diary.slice(-14).join('\n')}`, { cause: error })
    }
    // Closing the app at any moment, and opening it again, has to give back this very game.
    const written = JSON.stringify(save())
    const read = decodeSave(village, JSON.parse(written))
    if (!read.ok)
      throw new Error(`The save would not open again: ${read.reason === 'invalid' ? read.detail : read.reason}\n${diary.slice(-4).join('\n')}`)
    expect(read.value).toEqual(JSON.parse(written))
    leastCash = Math.min(leastCash, save().cash)
    if (save().day < THIRD_WEEK)
      inTwoWeeks = Object.keys(save().fitted).length
    mostJobs = Math.max(mostJobs, save().asked.length)
    save().deliveries.forEach(({ id, day }) => parcels.add(`${id} ${day}`))
  }
  return { save: save(), mended: mended(), mendedAway: mendedAway(), leastCash, mostJobs, inTwoWeeks, visited, played, parcels: parcels.size, lately: `${diary.slice(-12).join('\n')}\nbuying ${wanting().join()}\n` }
}
