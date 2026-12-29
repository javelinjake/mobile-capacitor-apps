import type { Queue } from '@ld/the-queue-core'
import { PICTURE } from '@ld/the-queue-core'

/** What's just happened, for the picture to show. None of it is saved, and none of it changes the game. */
export interface JustNow {
  /** Taps that counted, and how many people the last one brought. */
  taps: number
  brought: number
  /** Times the tea money's been added up, and what it came to the last time. */
  sales: number
  sold: number
  /** Times everybody's shuffled up for somebody new. */
  shuffles: number
}

export const NOTHING_YET: JustNow = { taps: 0, brought: 0, sales: 0, sold: 0, shuffles: 0 }

/**
 * Turns the numbers into things to see, at a pace somebody can follow: thousands may be joining every second, but the
 * queue shuffles up every couple of seconds for as long as anybody is, and never when nobody is.
 */
export class Happenings {
  private now = NOTHING_YET
  private sinceShuffle = 0
  private joined = 0
  private sinceSale = 0
  private earned = 0

  current(): JustNow {
    return this.now
  }

  tapped(before: Queue, after: Queue): JustNow {
    this.sinceShuffle = 0
    this.joined = 0
    this.now = { ...this.now, taps: this.now.taps + 1, brought: Math.max(1, Math.floor(after.people - before.people + 1e-6)), shuffles: this.now.shuffles + 1 }
    return this.now
  }

  played(before: Queue, after: Queue, seconds: number): JustNow {
    this.joined += Math.max(0, after.people - before.people)
    this.earned += Math.max(0, after.money - before.money)
    this.sinceShuffle += seconds
    this.sinceSale += seconds
    if (this.joined >= 1 && this.sinceShuffle >= PICTURE.betweenShuffles) {
      this.joined = 0
      this.sinceShuffle = 0
      this.now = { ...this.now, shuffles: this.now.shuffles + 1 }
    }
    // Less than a penny is left in the tin for next time.
    if (this.earned >= 0.01 && this.sinceSale >= PICTURE.betweenSales) {
      this.now = { ...this.now, sales: this.now.sales + 1, sold: this.earned }
      this.earned = 0
      this.sinceSale = 0
    }
    return this.now
  }
}
