export interface BootConfig {
  minPlayers: number
  /** The boot, with the space above it. Rows above `lidRow` are above the lid. */
  grid: { width: number, height: number }
  lidRow: number
  /** How many small things are already in each boot, and how big they may be. */
  starters: number
  starterMaxCells: number
  /** One pass per entry: the size of the item every boot is handed. */
  passCells: number[]
  placeMs: number
  /** After the deadline the server waits this long for the phones' automatic sends. */
  placeGraceMs: number
  /** Each boot trying to shut. */
  revealMs: number
  /** For each item a player gets fully below the lid. */
  itemPoints: number
  /** For everyone who packed a boot that shuts. */
  shutPoints: number
}

export const BOOT_CONFIG: BootConfig = {
  minPlayers: 2,
  grid: { width: 5, height: 6 },
  lidRow: 2,
  starters: 2,
  starterMaxCells: 3,
  passCells: [4, 5, 6],
  placeMs: 12_000,
  placeGraceMs: 2_000,
  revealMs: 4_000,
  itemPoints: 2,
  shutPoints: 3,
}

export function bootConfigProblems(config: BootConfig): string[] {
  const problems: string[] = []
  if (config.minPlayers < 2)
    problems.push('boot.minPlayers must be at least 2 (boots pass between players)')
  for (const [name, value] of [['placeMs', config.placeMs], ['revealMs', config.revealMs], ['grid.width', config.grid.width], ['grid.height', config.grid.height]] as const) {
    if (!(Number.isFinite(value) && value > 0))
      problems.push(`boot.${name} must be a positive number`)
  }
  if (config.lidRow < 1 || config.lidRow >= config.grid.height)
    problems.push('boot.lidRow must leave rows above and below the lid')
  if (config.passCells.length === 0)
    problems.push('boot.passCells needs at least one pass')
  return problems
}
