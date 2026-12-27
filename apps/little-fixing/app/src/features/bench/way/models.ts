/**
 * What each part looks like, cut through the two directions that matter: down the page is the way it gets pulled, with the
 * end that is held at the bottom, and across is the way that would want props. It is this shape all the way through, `deep`
 * squares of it.
 *
 * That is what makes the page honest. Laid with its `deep` side up, every layer sits on the one below. Laid on its side
 * across, everything above the bottom row sticks out over nothing. A test goes through them all and says if one is not so.
 */
export interface Model {
  rows: readonly string[]
  deep: number
}

const MODELS: Record<string, Model> = {
  // A curled finger, with the knuckle at the bottom and the hole for its pin.
  'claw-finger': {
    deep: 4,
    rows: [
      '..##....',
      '..###...',
      '...###..',
      '....###.',
      '....####',
      '....####',
      '....####',
      '...####.',
      '..####..',
      '.######.',
      '#######.',
      '###.###.',
      '#######.',
      '.#####..',
    ],
  },
  // His bottom teeth, from the side.
  'ghost-train-jaw': {
    deep: 7,
    rows: [
      '#...#...#...#..',
      '##..##..##..##.',
      '##..##..##..##.',
      '##..##..##..##.',
      '###############',
      '###############',
      '.#############.',
    ],
  },
  // A curved wall with two arms that clip round the drum.
  'candyfloss-guard': {
    deep: 9,
    rows: [
      '...##....##...',
      '...###..###...',
      '....##..##....',
      '....##..##....',
      '...###..###...',
      '..##########..',
      '.############.',
      '##############',
      '.############.',
    ],
  },
  // Out from the rail, and up at the end so the mat stays on.
  'helter-skelter-hooks': {
    deep: 5,
    rows: [
      '.......##.',
      '......###.',
      '.....####.',
      '....####..',
      '...####...',
      '...###....',
      '...###....',
      '...###....',
      '...###....',
      '##########',
      '##########',
      '##########',
    ],
  },
  'stall-pegs': {
    deep: 4,
    rows: [
      '....#....',
      '...##....',
      '...###...',
      '...###...',
      '...###...',
      '...###...',
      '...###...',
      '...###...',
      '...###...',
      '..#####..',
      '#########',
      '#########',
      '.#######.',
    ],
  },
  // A knob to pull on, and the skirt that goes down over the lever.
  'signal-lever-cap': {
    deep: 7,
    rows: [
      '...####...',
      '..######..',
      '.########.',
      '.########.',
      '..######..',
      '...####...',
      '...####...',
      '...####...',
      '...####...',
      '##########',
      '##########',
      '##########',
    ],
  },
  // From the square end, along the arm, to where you put your hands.
  'works-door-crank': {
    deep: 4,
    rows: [
      '......###',
      '......###',
      '......###',
      '......###',
      '.....####',
      '....####.',
      '...####..',
      '..####...',
      '..###....',
      '..###....',
      '######...',
      '######...',
      '######...',
    ],
  },
  // One piece of the rim, with three teeth on it.
  'lens-gear': {
    deep: 5,
    rows: [
      '..#.....#.....#..',
      '.###...###...###.',
      '.###...###...###.',
      '.###...###...###.',
      '#################',
      '#################',
      '.###############.',
    ],
  },
  // Your window box: the ledge at the bottom, out along the arm, and turned up at the end so the box stays on.
  'window-box-brackets': {
    deep: 4,
    rows: [
      '##........',
      '###.......',
      '.###......',
      '..##......',
      '..###.....',
      '..###.....',
      '..####....',
      '..#####...',
      '..######..',
      '..#######.',
      '##########',
      '##########',
      '##########',
    ],
  },
  // Rolled round its pin at one end, and flat against the wall at the other.
  'cat-flap-hinge': {
    deep: 6,
    rows: [
      '.####...',
      '##..##..',
      '##..##..',
      '##..##..',
      '.#####..',
      '...###..',
      '....##..',
      '....##..',
      '....##..',
      '....###.',
      '..#####.',
      '########',
      '########',
    ],
  },
  // A frame with a perch.
  'owl-box-front': {
    deep: 5,
    rows: [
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
  // A long runner that turns up at the front.
  'sledge-runner': {
    deep: 3,
    rows: [
      '......##',
      '.....###',
      '....###.',
      '...###..',
      '..###...',
      '..##....',
      '..##....',
      '..##....',
      '..###...',
      '.#####..',
      '########',
      '########',
    ],
  },
  // The bar goes over the door, and the sign hangs from the ring.
  'shop-sign-hook': {
    deep: 4,
    rows: [
      '...####...',
      '..##..##..',
      '..##..##..',
      '..##..##..',
      '...####...',
      '...###....',
      '...###....',
      '...###....',
      '##########',
      '##########',
      '.########.',
    ],
  },
  // A tongue, thin at the end that buzzes, on the thick end that goes in the slot.
  'fog-horn-reed': {
    deep: 5,
    rows: [
      '...##...',
      '...##...',
      '...##...',
      '...##...',
      '...##...',
      '...###..',
      '...###..',
      '..####..',
      '..####..',
      '..####..',
      '.######.',
      '########',
      '########',
    ],
  },
  // The boat pulls at the top of it, and the bolt goes through the bottom.
  'mooring-ring': {
    deep: 4,
    rows: [
      '....#####....',
      '..#########..',
      '.####...####.',
      '.###.....###.',
      '###.......###',
      '###.......###',
      '###.......###',
      '.###.....###.',
      '.####...####.',
      '..#########..',
      '..####.####..',
      '..###...###..',
      '..#########..',
    ],
  },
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

/** A thick peg, for a part nobody has drawn yet. */
const PLAIN: Model = {
  deep: 5,
  rows: [
    '...###...',
    '...###...',
    '...###...',
    '...###...',
    '...###...',
    '...###...',
    '..#####..',
    '#########',
    '#########',
    '#########',
  ],
}

export const modelOf = (part: string): Model => MODELS[part] ?? PLAIN
export const isModelled = (part: string): boolean => part in MODELS
