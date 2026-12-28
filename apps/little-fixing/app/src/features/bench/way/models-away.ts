import type { Model } from './models'

/** The ones that come in letters from away, with an end to hold at the bottom like all the rest in `models.ts`. */
export const MODELS_AWAY: Record<string, Model> = {
  // The strings go over the hook, and the dragon hangs from the plate at the bottom.
  'puppet-hook': {
    deep: 4,
    rows: [
      '.##.......',
      '.##...##..',
      '.##...###.',
      '.##....##.',
      '.###...##.',
      '..###.###.',
      '...#####..',
      '....###...',
      '....###...',
      '....###...',
      '.########.',
      '##########',
      '##########',
    ],
  },
  // It leans over to the north, on the foot that goes in the slot.
  'sundial-hand': {
    deep: 3,
    rows: [
      '.......##',
      '......###',
      '.....####',
      '....####.',
      '...####..',
      '...####..',
      '...####..',
      '...####..',
      '...####..',
      '.#######.',
      '#########',
      '#########',
    ],
  },
  // A long thin rod, with a thick end for two hands to hold.
  'gnome-rod': {
    deep: 3,
    rows: [
      '...##..',
      '...##..',
      '...##..',
      '...##..',
      '...##..',
      '...##..',
      '...##..',
      '..####.',
      '..####.',
      '..####.',
      '.######',
      '.######',
      '.######',
      '.######',
    ],
  },
  // The rope goes round the horn, and the screws go through the foot.
  'boat-cleat': {
    deep: 5,
    rows: [
      '##.......##',
      '###.....###',
      '.###...###.',
      '..#######..',
      '...#####...',
      '....###....',
      '....###....',
      '....###....',
      '....###....',
      '...#####...',
      '###########',
      '###########',
      '###########',
    ],
  },
  // Everybody hangs from the bolt at the bottom, by way of a long loop.
  'swing-link': {
    deep: 4,
    rows: [
      '...###...',
      '..#####..',
      '.###.###.',
      '.##...##.',
      '.##...##.',
      '.##...##.',
      '.##...##.',
      '.###.###.',
      '..#####..',
      '.#######.',
      '#########',
      '#########',
    ],
  },
  // An open hook, turned up at the end so that a gust cannot lift the ring off.
  'chime-hook': {
    deep: 4,
    rows: [
      '........##',
      '##......##',
      '##.....###',
      '###...###.',
      '.#######..',
      '..#####...',
      '...###....',
      '...###....',
      '...###....',
      '...###....',
      '...###....',
      '#########.',
      '#########.',
    ],
  },
}
