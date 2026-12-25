import type { Counts } from '@/lib/counts-list'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CountsQuestion } from '@/features/phone/CountsQuestion'

const counts = vi.hoisted(() => ({ isAsking: true, answerCounts: vi.fn() }))
vi.mock('@/lib/counts', () => ({ useCounts: vi.fn(() => counts), answerCounts: counts.answerCounts }))

beforeEach(() => {
  counts.isAsking = true
  counts.answerCounts.mockClear()
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect() {}
  })
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('the question about counting', () => {
  it.each([['Yes', true], ['No', false]])('takes "%s" for an answer', (words, isYes) => {
    // 1. Set up: it is being asked
    render(<CountsQuestion />)

    // 2. Do one thing: press that button
    fireEvent.click(screen.getByRole('button', { name: words }))

    // 3. Check: that is the answer, once
    expect(counts.answerCounts.mock.calls).toEqual([[isYes]])
  })

  it('gives both answers the same button', () => {
    // 1. Set up: it is being asked
    render(<CountsQuestion />)

    // 2. Do one thing: look at how the two are drawn
    const looks = screen.getAllByRole('button').map(({ className }) => className)

    // 3. Check: two, and alike
    expect(looks).toHaveLength(2)
    expect(new Set(looks).size).toBe(1)
  })

  it('takes Escape for a no', () => {
    // 1. Set up: it is being asked
    render(<CountsQuestion />)

    // 2. Do one thing: press Escape
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })

    // 3. Check: no
    expect(counts.answerCounts.mock.calls).toEqual([[false]])
  })

  it('says everything that would be sent', () => {
    // 1. Set up: something from the words for each of the eight counts, and for what is sent along with all of them
    const IN_WORDS: Record<keyof Counts | 'phone', string> = {
      part_fitted: 'Which part went in, on which day, and how long you’d played',
      area_opened: 'places you reach',
      wrong_plastic: 'plastics that didn’t suit',
      day_ended: 'how your days end',
      place_bought: 'or buy',
      ticket_seen: 'if you see',
      ticket_bought: 'or buy the ticket',
      setting_changed: 'which settings you change, but not what to',
      phone: 'the kind of phone',
    }

    // 2. Do one thing: ask
    render(<CountsQuestion />)

    // 3. Check: all of them are in the question
    const words = screen.getByRole('dialog').textContent!
    expect(Object.values(IN_WORDS).filter(some => !words.includes(some))).toEqual([])
  })

  it('has the privacy page beside it once there is one, and it opens outside the game', () => {
    // 1. Set up: a build with nowhere to send you, and one that has
    render(<CountsQuestion />)
    const before = screen.queryByRole('link')
    cleanup()
    vi.stubEnv('VITE_PRIVACY_URL', 'https://example.com/privacy')

    // 2. Do one thing: ask again
    render(<CountsQuestion />)

    // 3. Check: no link to nowhere, and then the right one
    const link = screen.getByRole<HTMLAnchorElement>('link', { name: 'Privacy policy' })
    expect(before).toBeNull()
    expect([link.href, link.target, link.rel]).toEqual(['https://example.com/privacy', '_blank', 'noreferrer'])
  })

  it('is not there when nothing is being asked', () => {
    // 1. Set up: it has been answered
    counts.isAsking = false

    // 2. Do one thing: draw it
    render(<CountsQuestion />)

    // 3. Check: nothing
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
