import { currentMotion, dotsFor, leanOf, MOTIONS, newSave, stand } from '@ld/any-other-business-core'
import { describe, expect, it } from 'vitest'
import { footLine, headingOf, motionInWords } from '@/features/meeting/meeting-words'
import { capitalised, changeInWords, counted, numberInWords, possessive } from '@/lib/words'

describe('small words', () => {
  // The minutes and the end screen both count things. “1 months” would look careless.
  it('counts one thing and several', () => {
    expect(counted(1, 'month')).toBe('1 month')
    expect(counted(11, 'month')).toBe('11 months')
    expect(numberInWords(11)).toBe('eleven')
    expect(numberInWords(40)).toBe('40')
  })

  it('says which way a meter went', () => {
    expect(changeInWords(8)).toBe('up 8')
    expect(changeInWords(-12)).toBe('down 12')
    expect(changeInWords(0)).toBe('no change')
  })

  it('tidies up names', () => {
    expect(capitalised('allotment committee')).toBe('Allotment committee')
    expect(possessive('March')).toBe('March’s')
  })
})

describe('the line under the buttons', () => {
  const resting = { buttonsOnly: false, isWelcome: false }

  // At rest it says how long you’ve lasted.
  it('counts the months', () => {
    expect(footLine(0, resting)).toBe('Your first month in the chair')
    expect(footLine(40, resting)).toBe('Eleven months in the chair')
  })

  // While dragging, it says whether letting go would do anything.
  it('says what letting go would do', () => {
    expect(footLine(40, { ...resting, lean: leanOf(60, 312) })).toBe('Keep going to approve')
    expect(footLine(40, { ...resting, lean: leanOf(-150, 312) })).toBe('Let go to reject')
    expect(footLine(0, { ...resting, isWelcome: true, lean: leanOf(-150, 312) })).toBe('Let go to accept')
  })

  // The first motion teaches the drag, unless they’ve asked for buttons.
  it('explains itself on the first motion', () => {
    expect(footLine(0, { buttonsOnly: false, isWelcome: true })).toBe('Drag the card left or right to decide')
    expect(footLine(0, { buttonsOnly: true, isWelcome: true })).toBe('Press a button to decide')
  })
})

it('the heading says which meeting and which item', () => {
  expect(headingOf(0)).toBe('May meeting, item 1 of 4')
  expect(headingOf(43)).toBe('March meeting, item 4 of 4')
})

// Somebody using a screen reader never sees the card or the meters, so this has to say both, and never the numbers
// a vote would move: sighted players only get dots.
it('reads a motion out with how things stand', () => {
  const term = { ...stand(MOTIONS, newSave(), 1).term!, meters: { residents: 50, budget: 9, echo: 60, ducks: 95 } }
  const words = motionInWords(currentMotion(MOTIONS, term), term)
  expect(words).toBe('Mr Rook, the clerk. Motion to confirm the new chair. That’s you. Do keep up. Residents 50, Budget 9, nearly empty, The Echo 60, Ducks 95, nearly full.')
})

it('dots only say how big a change is, not which way', () => {
  const motion = MOTIONS.find(({ id }) => id === 'lake')!
  expect(Object.values(dotsFor(motion.yes, 40)).every(dot => dot === undefined || dot === 'none' || dot === 'small' || dot === 'big')).toBe(true)
})
