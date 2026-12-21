export const PLAYERS = [
  'Kevin Phillips',
  'Kevin Davies',
  'Kevin Nolan',
  'Kevin Campbell',
  'Kevin De Bruyne',
  'Mesut Özil',
  'Thierry Henry',
  'Alan Shearer',
  'Harry Kane',
  'Paul Scholes',
  'Tugay Kerimoğlu',
  'Robert Pirès',
  'Andy Cole',
  'Les Ferdinand',
  'Dion Dublin',
].map((label, index) => ({ id: String(index), label }))

export const HEADLINES = [
  'Rich goes Kane for £40M',
  'Tom panic-buys twice before lunch',
  'Window shuts at midnight',
  'Adam yet to play',
]

export const MATES = [
  { id: 'you', label: 'You' },
  { id: 'rich', label: 'Rich' },
  { id: 'tom', label: 'Tom' },
  { id: 'adam', label: 'Adam' },
]

export const MORE_MATES = [...MATES, { id: 'sam', label: 'Sam' }, { id: 'jo', label: 'Jo' }]

/** A full league of twenty, for checking that long tables, grids and pips still fit a phone. */
export const TWENTY = ['You', 'Rich', 'Tom', 'Adam', 'Sam', 'Jo', 'Big Dave', 'Chris', 'Luke', 'Matty', 'Josh', 'Danny', 'Ollie', 'Harry', 'Kieran', 'Ben', 'Callum', 'Joe', 'Ryan', 'Alexander-Arnold']
  .map((label, index) => ({ id: `m${index}`, label }))
