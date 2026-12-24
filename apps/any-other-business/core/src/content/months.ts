/** The council year. May is 0 because that is when a new chair is elected. */
export const MONTHS = [
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
  'January',
  'February',
  'March',
  'April',
] as const

/** What else was in the room, for the top of the minutes. One for each month. */
export const ALSO_PRESENT = [
  'one wasp',
  'a warm trifle',
  'somebody’s dog',
  'a smell of chips',
  'half a marrow',
  'a damp hymn book',
  'a bucket, catching drips',
  'most of a mince pie',
  'one hot-water bottle',
  'a smell of paint',
  'a draught',
  'last year’s chair, briefly',
] as const

export const APOLOGIES = [
  'none offered',
  'the heating',
  'none, and none expected',
  'one, not accepted',
  'the kettle',
  'from the ducks, insincere',
] as const
