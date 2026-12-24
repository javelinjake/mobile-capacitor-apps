export interface ChartLabel { second: number, words: string }

/** About how wide a letter is at this size, in px, and the least room between two labels. */
const LETTER = 8.6
const GAP = 8

interface Placed { words: string, left: number, right: number }

/**
 * Puts each label under its moment. The first ones in the list matter most: one that would run into a label already
 * there is left out, and none hangs over the end of the chart.
 */
export function placeLabels(labels: ChartLabel[], seconds: number, width: number): Placed[] {
  const placed: Placed[] = []
  for (const { second, words } of labels) {
    const size = words.length * LETTER
    const left = Math.min(width - size, Math.max(0, second / seconds * width - size / 2))
    const right = left + size
    if (placed.every(other => left >= other.right + GAP || right <= other.left - GAP))
      placed.push({ words, left, right })
  }
  return placed.sort((a, b) => a.left - b.left)
}
