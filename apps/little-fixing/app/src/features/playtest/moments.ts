/**
 * The parts of the year the Playtest page skips to: what each is called, and what to try there. The page puts them in the
 * order they come. How to add one is in the README.
 */
export const MOMENTS = {
  'tide-line': { name: 'The tide is out', about: 'The beach has only just opened. Press A at whatever the sea has left, and it goes in your bag.' },
  'box': { name: 'A box to pack', about: 'You’re at the printer with a box somebody has ordered. Press A, lay it out, and tap things to turn them over.' },
  'last-free-evening': { name: 'The last free evening', about: 'You’re at the tram stop and the tram is mended. Press A to see the ticket.' },
  'after-the-ticket': { name: 'The morning after the ticket', about: 'You have the ticket. Get up, and take the tram to the harbour.' },
  'june': { name: 'June begins', about: 'The harbour is open. See who wants something there.' },
  'belt': { name: 'A bag full for Dov', about: 'You’re at the belt in Dov’s shop with enough from the beach. Press A to sort ten bits into his tubs.' },
  'july': { name: 'July begins', about: 'The allotments are open. See what’s broken up there.' },
  'which-way-up': { name: 'Which way up', about: 'You’re at the printer with a job measured. Press A, and choose which way up to print it.' },
  'side-quests': { name: 'Two side quests at once', about: 'Two people are waiting for something. Press B, and look under People in the notebook.' },
  'parcel': { name: 'A parcel on the step', about: 'The plastic you sent for has come. Press A to open it. The notebook sends for more.' },
  'august': { name: 'August begins', about: 'The pier is open. Walk to the end of it.' },
  'no-hole': { name: 'No hole to measure', about: 'You’re at the printer with a job that has nothing to measure. Press A, and draw it.' },
  'railcar': { name: 'The railcar’s first run', about: 'You’re at the station and nobody has been down the line yet. Press A, and go to Much Rattling.' },
  'much-rattling': { name: 'A day in Much Rattling', about: 'You’ve just got off the railcar with parts in your pocket. Fit them, and see what else is broken.' },
  'september': { name: 'September begins', about: 'The station is open. The afternoons are getting shorter.' },
  'pier-evening': { name: 'An evening on the pier', about: 'You’re at hook a duck. Press A to play. The claw’s in the arcade, a few steps back, and there’s plenty in the tin.' },
  'october': { name: 'October begins', about: 'The works is open, and one of its bays is yours to print in.' },
  'things-that-move': { name: 'Things that move', about: 'You’re at the printer with a job that has to turn. Press A, and work out how.' },
  'november': { name: 'November begins', about: 'The observatory is open, and it’s dark by teatime. The lighthouse is next.' },
  'last-piece': { name: 'The evening the light comes back', about: 'You’re at the top of the lighthouse with the last piece. Go up to the lens and press A: the evening comes by itself.' },
  'after-the-light': { name: 'The morning after', about: 'The story is over, and the side quests and Much Rattling are all still to do.' },
  'puzzle': { name: 'Today’s puzzle', about: 'You’re at the bench in your room, and there’s a tin on the end of it. Press A. It’s a new one each real day.' },
  'from-away': { name: 'A letter from away', about: 'Somebody you’ve never met has written, with something broken in the envelope. Go down to the mat, and post it back from Pat’s.' },
  'december': { name: 'December begins', about: 'After the ending, with boxes to print and people to help. It might snow.' },
  'january': { name: 'January begins', about: 'The same village in the coldest month. Snow is likeliest now.' },
  'letter': { name: 'A letter on the mat', about: 'It’s January, and something’s come through the front door. Go down to the kitchen and read it.' },
  'postcard': { name: 'A postcard come back', about: 'Something you posted has got there. It’s on the mat. Once you’ve read it, it’s on the wall over your bed.' },
  'february': { name: 'February begins', about: 'The same village with the days getting longer.' },
  'other-light': { name: 'The other light', about: 'You’re in the lens room after dark, and it’s saying something new. Press A, and follow it round the wheel.' },
  'march': { name: 'March begins', about: 'The same village in the windiest month.' },
  'boat': { name: 'The boat comes in', about: 'It’s Saturday morning, and there’s something in your bag for somebody you haven’t met. Go down to the harbour.' },
  'april': { name: 'April begins', about: 'The last month of the year, and the wettest. After this it’s May again.' },
  'friday': { name: 'A Friday at the harbour', about: 'Merrin’s over from the Skerry, and tied up at the jetty. Go down and say hello.' },
} as const

export type MomentId = keyof typeof MOMENTS
