import type { ChapterWords } from './types'

/** The story so far, for the story page: everything from the garden gate to the light. */
export const soFar: Record<string, ChapterWords> = {
  'the-gate': {
    name: 'The Gate',
    before: 'You’ve only just got here. The garden gate’s stuck.',
    during: 'You’ve moved in with Bex, a printer, and a gate that won’t open.',
    after: 'You made a handle for the garden gate, and the gate opened. That’s how it started.',
  },
  'the-high-street': {
    name: 'The High Street',
    before: 'Past the gate there’s a street, with people in it.',
    during: 'Everybody here has one small thing that doesn’t work. Everybody’s got used to it.',
    after: 'Word got round. You mended the tram, which nobody had driven for twenty-two years.',
  },
  'the-harbour': {
    name: 'The Harbour',
    before: 'The tram goes to the harbour, when it goes.',
    during: 'Boats, chips, and a notice that says it’s closed after dark.',
    after: 'Mags shouted, Noor took notes, and the lanterns went back up along the quay.',
  },
  'the-allotments': {
    name: 'The Allotments',
    before: 'Past Pat’s greenhouse, somebody’s growing something enormous.',
    during: 'Bees, onions, and a marrow that Fitz talks to.',
    after: 'You’ve met the marrow. It was a great honour, and nobody’s let you forget it.',
  },
  'the-pier': {
    name: 'The Pier',
    before: 'There’s a big wheel at the end of the harbour. It isn’t going round.',
    during: 'The big wheel’s turning. The ghost train’s nearly frightening.',
    after: 'The big wheel goes round. Mr Cole’s having a lovely time, and has told nobody.',
  },
  'the-station': {
    name: 'The Station',
    before: 'The station clock has stopped, and so have the trains.',
    during: 'Arthur’s been announcing trains to nobody. He’s very good at it.',
    after: 'The clock goes, the two o’clock comes in, and somebody got off it.',
  },
  'the-works': {
    name: 'The Works',
    before: 'There’s a big shut door by the railway, and a smell of oil.',
    during: 'The old works is open. One of the bays is yours.',
    after: 'The big door goes up and down. Behind the small one, somebody had left you a note.',
  },
  'the-hill': {
    name: 'The Hill',
    before: 'Somebody’s left a note under a door. They haven’t signed it.',
    during: 'There’s a light on in the observatory. Somebody’s been up there all along.',
    after: 'You met Ida, and Ida came down the hill. Then you all looked at the lighthouse.',
  },
  'the-light': {
    name: 'The Light',
    before: 'The lighthouse has been dark for twenty-two years. It wants a door handle, to begin with.',
    during: 'One gear, in eight pieces, and somebody to carry the other end of each.',
    after: 'It went round, and everybody saw their own window. You can still see it now.',
  },
}

/** The last thing on the page, always. Something is not here yet, and the page says so. */
export const MORE_TO_COME = 'There’s more track being laid past Great Wobbling. Arthur says it’ll be ready when it’s ready.'
