import numbers from './numbers.json'

/**
 * Everything about the bench that a designer might change. Shares are out of 100 and times are in thousandths of a second.
 * Heights over the printer's bed are in points: `bedUnevenBy` is the most one place can be higher than another, and the
 * nozzle moves `lowersBy` and `raisesBy` of them a second. The room a part has is in millimetres. `mostSkills` is as many
 * as any one job asks for, and about one time in `kindWordsOneIn` somebody has a kind word for a thing that came out wrong.
 */
export const {
  knack: KNACK,
  neatPaysMore: NEAT_PAYS_MORE,
  mostSkills: MOST_SKILLS,
  kindWordsOneIn: KIND_WORDS_ONE_IN,
  fit: FIT,
  layer: LAYER,
  corners: CORNERS,
} = numbers
