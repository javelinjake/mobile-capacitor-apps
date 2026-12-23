import { describe, expect, it } from 'vitest'
import { visibleGain } from '@/features/game/lib/best-formation'

const odds = (win: number, draw: number) => ({ win, draw, loss: 1 - win - draw })

describe('what switching formation is said to change', () => {
  it('says the better chance to win, as the player sees it', () => {
    expect(visibleGain(odds(0.1, 0.23), odds(0.14, 0.25))).toBe('win 10% → 14%')
  })

  it('says the smaller chance to lose when the win chance reads the same', () => {
    expect(visibleGain(odds(0.1, 0.23), odds(0.102, 0.31))).toBe('loss 67% → 59%')
  })

  it('offers nothing when every number on screen stays the same, or the win chance would drop', () => {
    expect(visibleGain(odds(0.1, 0.23), odds(0.104, 0.231))).toBeNull()
    expect(visibleGain(odds(0.3, 0.2), odds(0.29, 0.6))).toBeNull()
  })
})
