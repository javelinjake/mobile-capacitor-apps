import type { Shown } from '@/game/shown'
import { describe, expect, it } from 'vitest'
import { hear, SILENCE } from '@/features/village/hear'
import { newGame } from './play'

/** Standing on the high street with nothing in front of you, and one thing to do. */
const { session } = newGame()
const street: Shown = { ...session.getShown(), line: null, page: null, room: 'street', at: { x: 4, y: 9 }, facing: 'up', hint: null, goal: 'Measure the gate, on the high street', around: 'The high street. Len is two steps left.' }
/** What is said as each of these comes along, one after another. */
function said(...moments: Shown[]) {
  return moments.reduce<string[]>((words, _, index) => {
    const now = moments.slice(0, index + 1).reduce(hear, SILENCE).words
    return now === words.at(-1) ? words : [...words, now]
  }, [])
}

describe('what a screen reader says as you play', () => {
  it('is where you are each time you stop, with what to do next, or what A does instead', () => {
    // 1. Set up: a stop with nothing in front of you, a post on the way, and a stop in front of the gate
    const walking = { ...street, at: { x: 5, y: 9 }, hint: 'Read it' }
    const atTheGate = { ...street, at: { x: 6, y: 9 }, hint: 'Measure', around: 'The high street. A: Measure.' }

    // 2. Do one thing: walk from one to the other
    const words = said(street, walking, atTheGate)

    // 3. Check: twice, and not on the way
    expect(words).toEqual(['The high street. Len is two steps left. Measure the gate, on the high street.', 'The high street. A: Measure.'])
  })

  it('is not every step that somebody else takes while you stand still', () => {
    // 1. Set up: you are standing still
    // 2. Do one thing: Len walks past
    const words = said(street, { ...street, around: 'The high street. Len is one step left.' }, { ...street, around: 'The high street. Len is next to you, left.' })

    // 3. Check: said once
    expect(words).toHaveLength(1)
  })

  it('is the next thing to do, when that changes', () => {
    // 1. Set up: waiting for a print
    // 2. Do one thing: it finishes
    const words = said(street, { ...street, goal: 'The gate handle is ready' })

    // 3. Check: that, and not all the rest again
    expect(words[1]).toBe('The gate handle is ready.')
  })

  it('is nothing while somebody talks or a page is open, and where you are again afterwards', () => {
    // 1. Set up: somebody talking, and then a page
    const talking = { ...street, line: { who: 'Len', words: 'Morning.' } } as Shown
    const reading = { ...street, page: { kind: 'notebook' } } as Shown

    // 2. Do one thing: go through each, and back to standing still
    const words = said(street, talking, street, reading, street)

    // 3. Check: silent for each of them
    expect(words).toEqual([words[0], '', words[0], '', words[0]])
  })

  it('is how to stand up, while you are sitting', () => {
    // 1. Set up: standing by the bed
    // 2. Do one thing: sit down
    const words = said(street, { ...street, isSitting: true, hint: 'Stand up' })

    // 3. Check: only that
    expect(words.at(-1)).toBe('A: Stand up.')
  })
})
