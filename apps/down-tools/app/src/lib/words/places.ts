import type { SiteId } from '@ld/down-tools-core'

/** What you break into on the way down. */
export const PLACE_WORDS: Record<string, { name: string, line: string }> = {
  shelter: { name: 'A bomb shelter', line: 'The kettle is still warm.' },
  tube: { name: 'The Underground', line: 'Mind the gap. You are the gap.' },
  crystals: { name: 'A crystal cave', line: 'Nobody has ever seen this. Nobody has got a lamp out.' },
  dinosaur: { name: 'A dinosaur', line: 'It looks pleased to see somebody.' },
  lake: { name: 'An underground lake', line: 'There is a boat. Do not ask.' },
  ship: { name: 'A ship', line: 'It has taken a very wrong turn.' },
  record: { name: 'The deepest hole ever dug', line: 'The Russians stopped here, at 12,262 metres. You have not.' },
  mushrooms: { name: 'Giant mushrooms', line: 'You are not having one on toast.' },
  middle: { name: 'The middle of the Earth', line: 'There is a café. Of course there is a café.' },
  flag: { name: 'Somebody got here first', line: 'Golf balls and a flag.' },
  cheese: { name: 'The cheese cave', line: 'The mice have got it very nice in here.' },
  saucers: { name: 'The car park', line: 'Pay and display.' },
}

export const SITE_WORDS: Record<SiteId, { name: string, line: string, top: string }> = {
  garden: { name: 'The back garden', line: 'Right through the Earth. 12,742 kilometres.', top: 'the garden' },
  moon: { name: 'The Moon', line: 'Smaller, but the ground is a lot harder. It pays better too.', top: 'the Moon' },
}

/** What Dave says from his own hole when you can see him. */
export const DAVE_SAYS = [
  'Morning.',
  'Still going, are you?',
  'I\'m not racing.',
  'I could do with a brew.',
  'Nice hat.',
  'You\'ve missed a bit.',
  'It\'s not about how deep it is.',
  'Is that your nan?',
  'I had this hole first.',
  'My back\'s gone.',
  'Warm down here.',
  'Mine\'s neater.',
] as const

/** What he says on being overtaken. */
export const DAVE_BEATEN = [
  'Oi.',
  'I was having a rest.',
  'I let you have that one.',
  'Right. Sleeves up.',
  'My spoon\'s bent.',
  'You\'ve got a whole team.',
  'That\'s not fair, that.',
  'I\'m telling your nan.',
] as const

/** Something as deep as the hole, for how far down it is. Heights as published. */
export const DEPTH_FACTS: readonly [metres: number, line: string][] = [
  [1.6, 'You are in over your head.'],
  [4.4, 'A double-decker bus would fit.'],
  [10, 'As deep as a high diving board is high.'],
  [20, 'The Angel of the North would fit.'],
  [51.6, 'Nelson\'s Column would fit.'],
  [96, 'Big Ben\'s tower would fit, clock and all.'],
  [135, 'The London Eye would fit. It would be a tight turn.'],
  [158, 'Blackpool Tower would fit.'],
  [310, 'The Shard would fit.'],
  [500, 'Half a kilometre, in a back garden.'],
  [978, 'Scafell Pike would fit.'],
  [1085, 'Snowdon would fit, café and all.'],
  [1345, 'Ben Nevis would fit.'],
  [8849, 'Everest would fit.'],
]
