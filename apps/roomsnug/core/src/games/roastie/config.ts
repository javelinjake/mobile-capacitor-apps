export interface RoastieConfig {
  minPlayers: number
  rounds: number
  pickMs: number
  /** Once everyone has picked, the round closes this long later (or at its deadline, if that is sooner): a last chance to switch. */
  settleMs: number
  revealMs: number
  /** The last round's points are multiplied by this. */
  finalMultiplier: number
  /** How many dishes are served, by the size of the room: the first band whose `upTo` covers the players. */
  dishes: { upTo: number, count: number }[]
  /** How many dishes every menu in the content lists. */
  menuSize: number
  /** What a dish may be worth. */
  minPoints: number
  maxPoints: number
}

export const ROASTIE_CONFIG: RoastieConfig = {
  minPlayers: 2,
  rounds: 6,
  pickMs: 10_000,
  settleMs: 2_000,
  revealMs: 5_000,
  finalMultiplier: 2,
  dishes: [{ upTo: 5, count: 3 }, { upTo: 8, count: 4 }, { upTo: 12, count: 5 }],
  menuSize: 5,
  minPoints: 1,
  maxPoints: 9,
}

export function roastieConfigProblems(config: RoastieConfig): string[] {
  const problems: string[] = []
  if (config.minPlayers < 2)
    problems.push('roastie.minPlayers must be at least 2 (a dish to yourself needs someone to clash with)')
  for (const [name, value] of [['rounds', config.rounds], ['pickMs', config.pickMs], ['revealMs', config.revealMs], ['finalMultiplier', config.finalMultiplier]] as const) {
    if (!(Number.isFinite(value) && value > 0))
      problems.push(`roastie.${name} must be a positive number`)
  }
  if (config.dishes.length === 0 || config.dishes.some(band => band.count < 2 || band.count > config.menuSize))
    problems.push('roastie.dishes needs bands of 2 to menuSize dishes')
  return problems
}
