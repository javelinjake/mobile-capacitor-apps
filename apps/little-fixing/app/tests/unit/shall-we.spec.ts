import { arriving, newSave, partWords, rooms, scenes, village } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { gameFrom, mendedBut } from './play'
import { questsAnswered } from './side-quests'

/** "Shall we?" says Bex, at the lighthouse door. */

const SCENE = 'the-dark-lens'
const { says } = scenes.find(({ id }) => id === SCENE)!
const lighthouse = rooms.harbour.doors.find(({ to }) => to.room === 'lighthouse')!

/**
 * At the door with the handle, on an afternoon when Ida is still days from asking for the gear, and nobody has a side quest
 * left. It is a Wednesday, and what was on the kerb has gone home with you.
 */
function atTheDoor() {
  return gameFrom({
    day: 24,
    minute: 14 * 60,
    hasTicket: true,
    place: 'works-2',
    open: village.areas.map(({ id }) => id).filter(id => id !== 'lighthouse'),
    fitted: mendedBut('lighthouse-door-handle', 'lens-gear'),
    lastFitted: { Ida: 24 },
    asked: ['lighthouse-door-handle'],
    carrying: [{ part: 'lighthouse-door-handle', plastic: 'ASA' }],
    seen: scenes.map(({ id }) => id).filter(id => id !== SCENE && !id.startsWith('carry-') && id !== arriving('much-rattling')),
    quests: questsAnswered(0),
    apart: { ...newSave(1).apart, kerbDay: 24 },
  }, { room: 'harbour', ...rooms.harbour.entrances['from-lighthouse']!, facing: 'up' })
}

describe('the lighthouse, once its door has a handle', () => {
  it('has Bex go up to the dark lens with you, and leave you to it afterwards', { timeout: 30_000 }, () => {
    // 1. Set up: fit the handle, and hear what Bex says
    const { session, shown, pass, listen, goTo } = atTheDoor()
    const isBexHere = () => session.actors.some(({ who }) => who === 'Bex')
    session.pressA()
    pass(1)
    const atTheBottom = listen()
    const { goal } = shown()

    // 2. Do one thing: go in and all the way up
    goTo(lighthouse.at[0]!)
    for (let turn = 0; turn < 40 && shown().room !== 'lens-room'; turn++)
      goTo(rooms.lighthouse.doors.find(({ to }) => to.room === 'lens-room')!.at[0]!)
    pass(1)
    const atTheTop = listen()

    // 3. Check: the line led there, Bex said it all beside the lens, and goes once you are out of the way of the stairs. Then
    // nobody at home needs anything, which leaves the railcar
    expect(atTheBottom).toContain(partWords['lighthouse-door-handle']!.fitted[0]!.words)
    expect(goal).toBe('Bex wants to see the lens')
    expect(shown().room).toBe('lens-room')
    expect(atTheTop).toEqual(says.map(({ words }) => words))
    expect(isBexHere()).toBe(true)
    goTo({ x: 3, y: 7 })
    pass(10)
    expect([isBexHere(), shown().goal]).toEqual([false, 'The railcar goes to Much Rattling'])
  })
})
