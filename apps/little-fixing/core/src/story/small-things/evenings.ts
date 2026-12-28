import type { EveningWords } from './types'

/** An evening in with somebody, guessing. */
export const evenings: Record<string, EveningWords> = {
  'evening-len': {
    hint: 'Len’s at the stop, and there’s a game on',
    did: 'spent the evening with Len',
    hello: 'Sit yourself down. I’m thinking of one of your bits and pieces. You say which. No looking at my face.',
    bye: 'I’d have gone on all night, only the tram won’t drive itself. It’s had a go.',
  },
  'evening-lall': {
    hint: 'Mrs Lall’s asked you in for the evening',
    did: 'spent the evening with Mrs Lall',
    hello: 'I play this with the postman. He never wins. Now, I have something in mind, and it’s one of yours.',
    bye: 'Very good. I shall tell the postman what he’s up against.',
  },
  'evening-dov': {
    hint: 'Dov’s got nobody to play with this evening',
    did: 'spent the evening with Dov',
    hello: 'Right. Thinking of a thing. One you made. Not telling. That’s the game.',
    bye: 'That was all right. That was better than stocktaking.',
  },
  'evening-cole': {
    hint: 'Mr Cole’s shut early, for a game',
    did: 'spent the evening with Mr Cole',
    hello: 'No prizes. I’ve seen what prizes do to people. I have in mind an object. It’s of your making.',
    bye: 'Most enjoyable. I haven’t been fair to anybody all evening, and nobody’s asked for their money back.',
  },
  'evening-fitz': {
    hint: 'Fitz has a lamp lit in the shed',
    did: 'spent the evening in Fitz’s shed',
    hello: 'Mind the onions. Dad and me used to do this. One thinks of something, and the other one gets it wrong.',
    bye: 'You’re better at it than Dad was. He always said it was a leek.',
  },
  'evening-ida': {
    hint: 'It’s cloudy, so Ida’s free this evening',
    did: 'spent the evening with Ida',
    hello: 'Not a star to be had, so we’ll have to use our heads. I’m thinking of something of yours. Begin.',
    bye: 'It’s cleared up out there, and I hadn’t noticed. That’s the best thing I can say about an evening.',
  },
  'evening-bex': {
    hint: 'Bex has the cards out, and no cards',
    did: 'spent the evening with Bex',
    hello: 'We’ve lost the cards, so it’s this. I’m thinking of something you made. A good one. They’re all good ones.',
    bye: 'The cards were in the biscuit tin. I found them an hour ago. I didn’t like to stop.',
  },
  'evening-arthur': {
    hint: 'No more trains tonight, and Arthur’s about',
    did: 'spent the evening with Arthur',
    hello: 'The last train’s in, and it’s eleven hours to the next. I’ve something of yours in mind. Take your time.',
    bye: 'That was exactly an evening. I’ve timed it.',
  },
}
