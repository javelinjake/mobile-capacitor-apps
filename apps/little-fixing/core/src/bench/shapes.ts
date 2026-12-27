import type { Drawing } from './drawing'

/**
 * Every drawing in the game, as rows of dots and hashes, so that you can read one here and see what it is. A part says which
 * is its own in `shape`. `check` works each of them out from its clue alone, and fails if that is not what is drawn here.
 */
const all: Drawing[] = [
  // The station.
  {
    // From above: what you blow into, the slot, the round part with the pea in, and the ring it hangs by.
    id: 'guards-whistle',
    name: 'the whistle',
    clue: { kind: 'half', has: 'top', other: 'mirrored' },
    rows: [
      '..........',
      '....###...',
      '...#####..',
      '##########',
      '##.#####.#',
      '##.#####.#',
      '##########',
      '...#####..',
      '....###...',
      '..........',
    ],
  },
  {
    id: 'suitcase-wheel',
    name: 'the wheel',
    clue: { kind: 'half', has: 'left', other: 'mirrored' },
    rows: [
      '..######..',
      '.########.',
      '##..##..##',
      '##..##..##',
      '####..####',
      '####..####',
      '##..##..##',
      '##..##..##',
      '.########.',
      '..######..',
    ],
  },
  {
    // In the photograph a ticket is two squares, and a real one is four.
    id: 'ticket-machine-gear',
    name: 'the gear',
    clue: { kind: 'photograph', beside: 'a ticket', inPhoto: 2, really: 4 },
    rows: [
      '##..##..##',
      '##..##..##',
      '##########',
      '##########',
      '..##..##..',
      '..##..##..',
      '##########',
      '##########',
      '##..##..##',
      '##..##..##',
    ],
  },
  {
    id: 'model-train-coupling',
    name: 'the coupling',
    clue: { kind: 'smudged', runs: 'across', whole: 9, parts: [{ name: 'the plate', squares: 2 }, { name: 'the bar', squares: null }, { name: 'the hook', squares: 2 }] },
    rows: [
      '..........',
      '.......##.',
      '##.....##.',
      '##.....##.',
      '#########.',
      '#########.',
      '##........',
      '##........',
      '..........',
      '..........',
    ],
  },

  // The works.
  {
    // Two plates with a screw hole in each, and what you pull.
    id: 'pattern-drawer-pulls',
    name: 'the pull',
    clue: { kind: 'half', has: 'right', other: 'mirrored' },
    rows: [
      '####..####',
      '#.##..##.#',
      '####..####',
      '.##....##.',
      '.##....##.',
      '.##....##.',
      '.##....##.',
      '.########.',
      '..######..',
      '..........',
    ],
  },

  // Your house.
  {
    id: 'landing-lamp',
    name: 'the lamp',
    clue: { kind: 'half', has: 'left', other: 'mirrored' },
    rows: [
      '...####...',
      '..######..',
      '..######..',
      '.########.',
      '##########',
      '....##....',
      '....##....',
      '....##....',
      '..######..',
      '.########.',
    ],
  },

  // Side quests.
  {
    id: 'hello-letter',
    name: 'the letter',
    clue: { kind: 'photograph', beside: 'Arthur’s hat', inPhoto: 1, really: 2 },
    rows: [
      '##......##',
      '##......##',
      '##......##',
      '##......##',
      '##########',
      '##########',
      '##......##',
      '##......##',
      '##......##',
      '##......##',
    ],
  },
  {
    // A card for the fair organ. The holes are the tune.
    id: 'organ-card',
    name: 'the card',
    clue: {
      kind: 'smudged',
      runs: 'across',
      whole: 10,
      parts: [
        { name: 'the near edge', squares: 1 },
        { name: 'the first notes', squares: 3 },
        { name: 'the rest between', squares: null },
        { name: 'the last note', squares: 2 },
        { name: 'the far edge', squares: 2 },
      ],
    },
    rows: [
      '##########',
      '#...######',
      '#...######',
      '######..##',
      '######..##',
      '#...######',
      '#...######',
      '##########',
      '#...######',
      '##########',
    ],
  },

  // Down the line.
  {
    // It holds a shutter back against the wall. One end is the other, turned right round.
    id: 'shutter-dog',
    name: 'the shutter dog',
    clue: { kind: 'half', has: 'top', other: 'turned' },
    rows: [
      '..####....',
      '.##..##...',
      '.##.......',
      '..###.....',
      '...####...',
      '...####...',
      '.....###..',
      '.......##.',
      '...##..##.',
      '....####..',
    ],
  },
  {
    // The comb the threads go through.
    id: 'loom-reed',
    name: 'the reed',
    clue: { kind: 'smudged', runs: 'down', whole: 10, parts: [{ name: 'the top bar', squares: 2 }, { name: 'the teeth', squares: null }, { name: 'the bottom bar', squares: 3 }] },
    rows: [
      '##########',
      '##########',
      '#..#..#..#',
      '#..#..#..#',
      '#..#..#..#',
      '#..#..#..#',
      '#..#..#..#',
      '##########',
      '##########',
      '##########',
    ],
  },
  {
    // A plate with a hole for the screw, and the hook that comes down over the lid.
    id: 'picnic-box-latch',
    name: 'the latch',
    clue: { kind: 'photograph', beside: 'a sandwich', inPhoto: 2, really: 4 },
    rows: [
      '######....',
      '######....',
      '##..####..',
      '##..####..',
      '########..',
      '########..',
      '......##..',
      '......##..',
      '....####..',
      '....####..',
    ],
  },

  // The Other Light.
  {
    id: 'code-wheel',
    name: 'the code wheel',
    clue: {
      kind: 'smudged',
      runs: 'down',
      whole: 10,
      parts: [
        { name: 'the top', squares: 1 },
        { name: 'the shoulder', squares: 2 },
        { name: 'the middle', squares: null },
        { name: 'the other shoulder', squares: 2 },
        { name: 'the bottom', squares: 1 },
      ],
    },
    rows: [
      '...####...',
      '.########.',
      '.########.',
      '####..####',
      '####..####',
      '####..####',
      '####..####',
      '.########.',
      '.########.',
      '...####...',
    ],
  },

  // Letters from away.
  {
    // The bar it goes on by, and three feathers. In the photograph a brick is one square, and a real one is two.
    id: 'weathercock-tail',
    name: 'the tail',
    clue: { kind: 'photograph', beside: 'a brick', inPhoto: 1, really: 2 },
    rows: [
      '......####',
      '......####',
      '....####..',
      '....####..',
      '######....',
      '######....',
      '....####..',
      '....####..',
      '......####',
      '......####',
    ],
  },
  {
    // Two handles, and a mouth that closes on the lid.
    id: 'jar-opener',
    name: 'the opener',
    clue: { kind: 'half', has: 'top', other: 'mirrored' },
    rows: [
      '....#####.',
      '...##...##',
      '..##......',
      '.##.......',
      '###.......',
      '###.......',
      '.##.......',
      '..##......',
      '...##...##',
      '....#####.',
    ],
  },
  {
    // Arms up, and a skirt with some spin in it.
    id: 'music-box-dancer',
    name: 'the dancer',
    clue: { kind: 'half', has: 'left', other: 'mirrored' },
    rows: [
      '.##....##.',
      '..##..##..',
      '...#..#...',
      '...####...',
      '....##....',
      '...####...',
      '..######..',
      '.########.',
      '....##....',
      '...####...',
    ],
  },
  {
    // Up to a point, and a peg at the bottom to go in the head.
    id: 'rocking-horse-ear',
    name: 'the ear',
    clue: {
      kind: 'smudged',
      runs: 'down',
      whole: 10,
      parts: [
        { name: 'the tip', squares: 2 },
        { name: 'the thin part', squares: 2 },
        { name: 'the wide part', squares: null },
        { name: 'the peg', squares: 2 },
      ],
    },
    rows: [
      '....##....',
      '....##....',
      '...####...',
      '...####...',
      '..######..',
      '..######..',
      '..######..',
      '..######..',
      '....##....',
      '....##....',
    ],
  },
  {
    // Two planks, and a middle one that goes up to a point with a window in it. The two lumps down one side are the hinge.
    id: 'castle-door',
    name: 'the door',
    clue: {
      kind: 'smudged',
      runs: 'across',
      whole: 8,
      parts: [
        { name: 'the hinge', squares: 1 },
        { name: 'the near plank', squares: 2 },
        { name: 'the middle plank', squares: null },
        { name: 'the far plank', squares: 2 },
      ],
    },
    rows: [
      '..........',
      '...###....',
      '.#####....',
      '########..',
      '.##...##..',
      '.##...##..',
      '.#######..',
      '########..',
      '.#######..',
      '.#######..',
    ],
  },

  // The lens gear, sixth piece.
  {
    // The corner of the big drawing that never turned up: the rim, and three of its teeth.
    id: 'lens-corner',
    name: 'the corner',
    clue: {
      kind: 'smudged',
      runs: 'across',
      whole: 10,
      parts: [
        { name: 'the first tooth', squares: 2 },
        { name: 'the first gap', squares: 1 },
        { name: 'the second tooth', squares: null },
        { name: 'the second gap', squares: 2 },
        { name: 'the last tooth', squares: 2 },
      ],
    },
    rows: [
      '##........',
      '##........',
      '##.###....',
      '######....',
      '######..##',
      '##########',
      '##########',
      '##########',
      '..........',
      '..........',
    ],
  },
]

/** By name. */
export const drawings: Record<string, Drawing> = Object.fromEntries(all.map(drawing => [drawing.id, drawing]))
