/**
 * Where things sit in a goal drawn as a grid of spots. Spot `n` is on row `floor(n / columns)`, column `n % columns`.
 * Positions are percentages of the goal, so the ball or the gloves can slide between spots with a CSS transition.
 */

export interface MarkerPosition {
  /** Percent from the left edge of the goal. */
  left: number
  /** Percent from the top edge. Over 100 is below the goal line, where the ball waits to be kicked. */
  top: number
}

/** The spot a marker rests at: the middle of the chosen spot, or just below the goal, in the middle, before a choice. */
export function markerPosition(picked: number | null, rows: number, columns: number): MarkerPosition {
  if (picked === null || picked < 0 || picked >= rows * columns)
    return { left: 50, top: 112 }
  const row = Math.floor(picked / columns)
  const column = picked % columns
  return { left: ((column + 0.5) / columns) * 100, top: ((row + 0.5) / rows) * 100 }
}

/** How many rows of spots the goal shows: both rows normally, one (three spots) in sudden death or for a keeper. */
export const goalRows = (full: boolean): number => (full ? 2 : 1)
