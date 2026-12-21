// How many players will name each answer: estimates, like football's and rugby's, until real answers replace them.
// Every number is here.

export const SHARES = {
  /** Of everyone who answers, the part who give some valid answer, by difficulty. The rest pick wrong or run out. */
  coverage: { easy: 0.9, medium: 0.78, hard: 0.62 },
  /** The share of the most-named answer, by difficulty. The curve's steepness is fitted to hit it. */
  top: { easy: 0.3, medium: 0.24, hard: 0.18 },
  /** Driver weight: fame times (1 + this × titles + that × √wins), so champions and winners come to mind first. */
  titleBoost: 0.3,
  winBoost: 0.08,
  /** Team weight: fame times (1 + this × √Grand Prix wins). */
  teamWinBoost: 0.1,
  /** Boss weight: fame times this for anyone in charge of a team since `recentFrom` (the bosses fans watch now). */
  recentBossBoost: 1.5,
  recentFrom: 2010,
  /** Circuit weight: fame times (1 + this × √Grands Prix held), so Monaco and Monza come before Lusail. */
  heldBoost: 0.35,
  /** With few answers, the top share is at least this many times an even split. */
  fewAnswers: 1.6,
  /**
   * The steepest the curve may get (the power on the weights). Steeper reaches the top share on lists of near-equal
   * fame, but crushes the rest to nothing: Todt and Dennis would get 0.1% of "a boss with a Constructors' title".
   */
  steepest: 3,
  /** No answer is given less than this. */
  floor: 0.001,
} as const

export type Difficulty = keyof typeof SHARES.coverage

/** Shares for these weights: a power curve over them, fitted towards `SHARES.top` but no steeper than `steepest`. */
export function sharesFor(weights: number[], difficulty: Difficulty): number[] {
  const coverage = SHARES.coverage[difficulty]
  // With few answers an even split already beats the usual top share; the best known still stands out.
  const target = Math.min(coverage * 0.75, Math.max(SHARES.top[difficulty], SHARES.fewAnswers * coverage / weights.length))
  const curve = (k: number) => {
    const powered = weights.map(w => Math.max(w, 1) ** k)
    const total = powered.reduce((a, b) => a + b, 0)
    return powered.map(p => coverage * p / total)
  }
  let low = 0
  let high: number = SHARES.steepest
  if (Math.max(...curve(low)) >= target)
    return round(curve(low), coverage)
  for (let step = 0; step < 40; step++) {
    const mid = (low + high) / 2
    if (Math.max(...curve(mid)) > target)
      high = mid
    else
      low = mid
  }
  return round(curve(low), coverage)
}

/** Three decimals, at least the floor, and never more than the coverage in total. */
function round(shares: number[], coverage: number): number[] {
  const rounded = shares.map(share => Math.max(SHARES.floor, Math.round(share * 1000) / 1000))
  let over = rounded.reduce((a, b) => a + b, 0) - coverage
  for (let i = 0; over > 1e-9 && i < rounded.length * 10; i++) {
    const top = rounded.indexOf(Math.max(...rounded))
    rounded[top] = Math.round((rounded[top]! - 0.001) * 1000) / 1000
    over -= 0.001
  }
  return rounded
}
