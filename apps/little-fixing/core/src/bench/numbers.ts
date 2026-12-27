import numbers from './numbers.json'

/**
 * Everything about the bench that a designer might change. Shares are out of 100 and times are in thousandths of a second.
 * Heights over the printer's bed are in points: `bedUnevenBy` is the most one place can be higher than another, and the
 * nozzle moves `lowersBy` and `raisesBy` of them a second. Nobody is asked for a first layer before `fromDay`. The room a part has is in millimetres. `mostSkills` is as many
 * as any one job asks for, and about one time in `kindWordsOneIn` somebody has a kind word for a thing that came out wrong.
 * Printing with props takes `propsTake` out of 100 of what it takes without. `newBoards` and `newDrawings` are for making up
 * puzzles, and `gearsToUse` is how often a made-up board wants two, three or four. A plate takes `squareTakes` village
 * minutes for each square of its tallest block, and a good way to pack one is the best of `goodTries`. A block in your hand
 * goes to a place up to `reach` squares away, keeps the one it has until another is nearer by `keeps`, and is over the plate
 * until its middle is `overhang` past the edge.
 */
export const {
  knack: KNACK,
  neatPaysMore: NEAT_PAYS_MORE,
  mostSkills: MOST_SKILLS,
  kindWordsOneIn: KIND_WORDS_ONE_IN,
  fit: FIT,
  layer: LAYER,
  corners: CORNERS,
  way: WAY,
  shape: SHAPE,
  plate: PLATE,
  newBoards: NEW_BOARDS,
  newDrawings: NEW_DRAWINGS,
} = numbers
