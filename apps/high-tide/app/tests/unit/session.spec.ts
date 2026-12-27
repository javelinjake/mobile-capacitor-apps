import type { Scoop } from '@ld/high-tide-core'
import type { PlaySession } from '@/lib/tide/session'
import { beachById, runTide } from '@ld/high-tide-core'
import { describe, expect, it } from 'vitest'
import { createPlaySession } from '@/lib/tide/session'

const beach = beachById('first-paddle')!
const wall: Scoop = { dig: false, x1: 160, y1: 392, x2: 230, y2: 392 }
const FRAME = 1000 / 60

function playOut(session: PlaySession, frame = FRAME, isFaster = false) {
  let frames = 0
  while (session.getView().phase === 'tide' && frames < 20_000) {
    session.pass(frame, isFaster)
    frames++
  }
  return frames
}

describe('digging', () => {
  it('stops at ten scoops', () => {
    const session = createPlaySession(beach, [])
    const goes = Array.from({ length: 11 }, (_, index) => session.dig({ ...wall, y1: 200 + index * 15, y2: 200 + index * 15 }))
    expect(goes.slice(9)).toEqual(['dug', 'none-left'])
    expect(session.getView().scoops).toHaveLength(10)
  })

  it('takes scoops back one at a time, or all at once', () => {
    const session = createPlaySession(beach, [wall, { ...wall, y1: 340, y2: 340 }])
    session.undo()
    expect(session.getView().scoops).toEqual([wall])
    session.clear()
    expect(session.getView().scoops).toEqual([])
  })

  it('is over once the tide is in', () => {
    const session = createPlaySession(beach, [wall])
    session.letIn()
    expect(session.dig({ ...wall, y1: 340, y2: 340 })).toBe('none-left')
    session.undo()
    expect(session.getView().scoops).toEqual([wall])
  })
})

describe('the tide', () => {
  const truth = runTide(beach, [wall]).left

  it.each([
    ['a 60 Hz phone', FRAME, false],
    ['a 120 Hz phone', FRAME / 2, false],
    ['a phone that can only manage 30', FRAME * 2, false],
    ['faster tides', FRAME, true],
  ])('ends the same on %s', (_, frame, isFaster) => {
    const session = createPlaySession(beach, [wall])
    session.letIn()
    playOut(session, frame, isFaster)
    expect(session.getView().phase).toBe('won')
    expect(session.getView().ending?.left).toBe(truth)
  })

  it('takes half as long with faster tides', () => {
    const [slow, fast] = [createPlaySession(beach, [wall]), createPlaySession(beach, [wall])]
    slow.letIn()
    fast.letIn()
    expect(playOut(fast, FRAME, true)).toBeCloseTo(playOut(slow) / 2, -1)
  })

  it('goes one picture a wave with less movement, and ends the same', () => {
    const session = createPlaySession(beach, [wall])
    session.letIn()
    const waves: number[] = []
    while (session.getView().phase === 'tide') {
      session.passToNextPicture()
      waves.push(session.getView().wave)
    }
    expect(waves.slice(0, beach.waves.length)).toEqual(beach.waves.map((_, index) => index + 1))
    expect(session.getView().ending?.left).toBe(truth)
  })

  it('hits once for each wave, and says when it is over', () => {
    const session = createPlaySession(beach, [wall])
    const moments: string[] = []
    session.onMoment(moment => moments.push(moment))
    session.letIn()
    playOut(session)
    expect(moments.filter(moment => moment === 'hit')).toHaveLength(beach.waves.length)
    expect(moments.at(-1)).toBe('over')
  })

  it('starts another go on clean sand, with nothing left of the last one', () => {
    const session = createPlaySession(beach, [wall])
    session.letIn()
    playOut(session)
    session.clear()
    expect(session.getView()).toMatchObject({ phase: 'digging', scoops: [], percent: 100, wave: 0, ending: undefined })
    expect(session.getTide().step).toBe(0)
    expect(session.getTide().sand.some(height => height !== 0)).toBe(false)
  })

  it('puts the digging back as it was, for somebody who asks for it', () => {
    const session = createPlaySession(beach, [wall])
    session.letIn()
    playOut(session)
    session.goBack()
    expect(session.getView()).toMatchObject({ phase: 'digging', scoops: [wall], ending: undefined })
    expect(session.getTide().step).toBe(0)
  })

  it('counts a go once its tide is over, however the next one starts, and not one that was stopped', () => {
    const session = createPlaySession(beach, [wall], 4)
    session.letIn()
    session.pass(FRAME)
    session.goBack()
    expect(session.getView().goes).toBe(4)
    session.letIn()
    playOut(session)
    expect(session.getView().goes).toBe(4)
    session.clear()
    expect(session.getView().goes).toBe(5)
    session.dig(wall)
    session.undo()
    expect(session.getView().goes).toBe(5)
  })
})
