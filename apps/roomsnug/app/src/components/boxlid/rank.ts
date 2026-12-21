/** A rank number on a coloured tile: gold, then the other two tile colours, then plain. */
export function rankTile(rank: number): string {
  return rank === 1 ? 'bg-tile-2' : rank === 2 ? 'bg-tile-1' : rank === 3 ? 'bg-tile-3' : 'bg-base-100'
}
