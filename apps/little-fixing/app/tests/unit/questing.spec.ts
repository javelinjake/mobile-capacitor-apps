import { answerTo, isOver, village } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { createSession } from '@/game/session'
import { newGame } from '@/game/store'
import { gameFrom } from './play'
import { createRobot } from './robot'
import { readyFor } from './side-quests'
import { playToTheEnd } from './to-the-end'

const { list } = village.quests
const IN_BED = newGame(1).here

describe.each(list.map(quest => [quest.id, quest] as const))('the side quest %s, played', (id, quest) => {
  it.each([0, 1] as const)('can be done by somebody who only does what they are led to, with answer %i', { timeout: 60_000 }, (answer) => {
    // 1. Set up: the day it can first be asked about, and somebody who says yes and has made up their mind
    const robot = createRobot(gameFrom(readyFor(quest), IN_BED).session, { answer })

    // 2. Do one thing: play until it is over
    for (let turn = 0; turn < 150 && !isOver(robot.save(), quest); turn++)
      robot.doSomething()

    // 3. Check: it is, with the answer they gave, everything it made is in, and it took no more than a few days
    const { day } = robot.save()
    expect(isOver(robot.save(), quest), robot.diary.slice(-12).join('\n')).toBe(true)
    expect(answerTo(robot.save(), id)).toBe(quest.answers![answer])
    expect(quest.steps.filter(step => step.kind === 'make' && !robot.save().fitted[step.part])).toEqual([])
    expect(day - quest.from).toBeLessThanOrEqual(4)
  })
})

describe('the whole game, with side quests', () => {
  it('is finished inside the same six to eight weeks by somebody who says yes to all of them, with the ones that came up done as well', { timeout: 180_000 }, () => {
    // 1. Set up: the first morning, and somebody who always has a minute, and always gives the second answer
    const session = createSession(newGame(4), { village, roll: () => 0.5, onFit: () => {} })

    // 2. Do one thing: play, until the morning after the light comes back
    const { save, mended, lately } = playToTheEnd(session, { answer: 1 })

    // 3. Check: all 60 are in, it took no longer than the longest it takes with none of them, and the first side quests are over the way they said
    expect(mended, lately).toBe(60)
    expect(save.seen).toContain('the-light')
    expect(save.day).toBeLessThanOrEqual(52)
    const over = list.filter(quest => isOver(save, quest))
    expect(over.length).toBeGreaterThanOrEqual(5)
    expect(over.map(({ id }) => answerTo(save, id))).toEqual(over.map(({ answers }) => answers![1]))
  })
})
