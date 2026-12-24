import type { Wedding } from '../src'
import { describe, expect, it } from 'vitest'
import { allFiles, dailyFiles, readWeddings } from '../scripts/files'
import { ARCHIVE_SIZE, FEUD_PAIRS, seatsBetween, WEEK } from '../src'
import { BY_HAND, grade, hasOneAnswer, makeWedding, planFor, problemsWith, problemsWithDates, problemsWithIds, solve } from '../src/maker'
import { TODAY } from './test-helpers'

describe('the solver', () => {
  // The puzzle worked through by hand in the build spec.
  it('finds exactly one answer for today’s table', () => {
    expect(solve(TODAY)).toEqual([TODAY.answer])
  })

  // Proves it isn't always saying "one": each of these clues is there for a reason.
  it('finds two answers when a clue is removed', () => {
    for (const clue of TODAY.clues) {
      const without = TODAY.clues.filter(other => other !== clue)
      expect(solve({ ...TODAY, clues: without }), clue.words).toHaveLength(2)
    }
  })

  // Keith in two places at once is no wedding at all.
  it('finds nothing when the clues disagree', () => {
    const impossible = [...TODAY.clues, { kind: 'together', a: 'keith', b: 'jean' } as const]
    expect(solve({ ...TODAY, clues: impossible })).toEqual([])
    expect(hasOneAnswer({ ...TODAY, clues: impossible })).toBe(false)
  })
})

describe('the grader', () => {
  // A Thursday table should be gentle, and never need a guess.
  it('finishes today’s table without guessing, in one or two rounds', () => {
    const { tries, rounds } = grade(TODAY, TODAY.answer)
    expect(tries).toBe(0)
    expect(rounds).toBeLessThanOrEqual(2)
  })

  // The hints follow these steps, so each one has to be right and nobody can be missed.
  it('puts every guest in the right chair, one at a time', () => {
    const { steps } = grade(TODAY, TODAY.answer)
    expect(steps.map(step => step.person).sort()).toEqual([...TODAY.guests].sort())
    for (const step of steps)
      expect(TODAY.answer[step.chair]).toBe(step.person)
  })

  // With no clues there is nothing to reason from, so it has to guess.
  it('counts a guess when it is stuck', () => {
    expect(grade({ ...TODAY, clues: [] }, TODAY.answer).tries).toBeGreaterThan(0)
  })
})

describe('making a wedding', () => {
  // The same date always makes the same wedding, so a year can be made again and come out identical.
  it('makes the same wedding from the same id', () => {
    const plan = planFor('2027-03-01')
    expect(makeWedding('2027-03-01', plan)).toEqual(makeWedding('2027-03-01', plan))
    expect(makeWedding('2027-03-01', plan)).not.toEqual(makeWedding('2027-03-02', plan))
  })

  it('makes one that passes its own check, at every size', () => {
    for (const [day, plan] of WEEK.slice(0, 6).entries())
      expect(problemsWith(makeWedding(`try-${day}`, plan))).toEqual([])
  })
})

describe('the check', () => {
  // Break one thing at a time and make sure the check notices.
  it('notices every kind of bad wedding', () => {
    const broken = (change: Partial<Wedding>) => problemsWith({ ...TODAY, ...change }).join('\n')
    expect(broken({ clues: TODAY.clues.slice(1) })).toContain('more than one answer')
    expect(broken({ clues: [...TODAY.clues, { kind: 'together', a: 'keith', b: 'jean', words: 'x' }] })).toContain('no answer')
    expect(broken({ answer: [...TODAY.answer].reverse() })).toContain('not the one in the file')
    expect(broken({ clues: TODAY.clues.map(clue => ({ ...clue, words: 'x'.repeat(39) })) })).toContain('too long')
    expect(broken({ hints: [] })).toContain('no hint about keith')
  })

  // A date used twice would show the same day two weddings, and a skipped one would show the stand-in.
  it('notices a date used twice or skipped', () => {
    const on = (id: string) => ({ ...TODAY, id })
    expect(problemsWithDates([on('2027-01-01'), on('2027-01-02')])).toEqual([])
    expect(problemsWithDates([on('2027-01-01'), on('2027-01-01')])).toHaveLength(1)
    expect(problemsWithDates([on('2027-01-01'), on('2027-01-03')])).toHaveLength(1)
    expect(problemsWithIds([on('hall-01'), on('hall-01')])).toHaveLength(1)
  })
})

describe('the weddings that ship', () => {
  const weddings = allFiles().flatMap(readWeddings)
  const dailies = dailyFiles().flatMap(readWeddings)

  // One broken wedding ruins that day for everybody, so every one is solved and graded again here.
  it('are all fit to play', () => {
    expect(weddings.flatMap(problemsWith)).toEqual([])
    expect(problemsWithIds(weddings)).toEqual([])
  })

  it('run from Christmas Eve 2026 to the end of 2027 without a gap', () => {
    expect(problemsWithDates(dailies)).toEqual([])
    expect(dailies[0]).toEqual(TODAY)
    expect(dailies.at(-1)!.id).toBe('2027-12-31')
  })

  // Small and gentle on Monday, large and hard on Sunday.
  it('are the right size and difficulty for the day of the week', () => {
    for (const wedding of dailies) {
      const plan = planFor(wedding.id)
      expect(wedding.seats, wedding.id).toBe(plan.seats)
      expect(wedding.rounds, wedding.id).toBeGreaterThanOrEqual(plan.fewestRounds)
      expect(wedding.rounds, wedding.id).toBeLessThanOrEqual(plan.mostRounds)
    }
  })

  it('fill the archive, and include the ones written by hand', () => {
    expect(readWeddings('archive.json')).toHaveLength(ARCHIVE_SIZE)
    for (const wedding of BY_HAND)
      expect(weddings).toContainEqual(wedding)
  })

  // An answer with Keith beside Jean would be a very different family.
  it('never leave two people with a feud side by side', () => {
    for (const { id, answer, seats } of weddings) {
      for (const [one, other] of Object.values(FEUD_PAIRS)) {
        if (answer.includes(one) && answer.includes(other))
          expect(seatsBetween(answer.indexOf(one), answer.indexOf(other), seats), id).not.toBe(1)
      }
    }
  })
})
