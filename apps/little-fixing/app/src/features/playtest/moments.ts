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
  'december': { name: 'December begins', about: 'After the ending, with boxes to print and people to help. It might snow.' },
  'january': { name: 'January begins', about: 'The same village in the coldest month. Snow is likeliest now.' },
  'february': { name: 'February begins', about: 'The same village with the days getting longer.' },
  'march': { name: 'March begins', about: 'The same village in the windiest month.' },
  'april': { name: 'April begins', about: 'The last month of the year, and the wettest. After this it’s May again.' },
  // The big days, each at the thing that starts it.
  'mending-morning': { name: 'Mending Morning', about: 'You’re at the table by the café. Press A, and work out how each thing in the bags broke.' },
  'long-table': { name: 'The Long Table', about: 'You’re at the tables on the quay. Press A, and put rings under the legs until they’re level.' },
  'fete': { name: 'The Fete', about: 'You’re at the first of three stalls. Press A to guess the bear’s name, then try the other two.' },
  'regatta': { name: 'The Regatta', about: 'You’re at the boats. Press A, choose a hull, a weight and a sail, and race.' },
  'marrow-show': { name: 'The Marrow Show', about: 'You’re the judge. Press A, measure the marrows, and give out three rosettes.' },
  'lantern-walk': { name: 'The Lantern Walk', about: 'You’re at the bench at the allotments. Press A, draw your lantern, and walk down to the harbour.' },
  'bonfire-night': { name: 'Bonfire Night', about: 'You’re at the rack on the quay. Press A, and choose the order the fireworks go up in.' },
  'longest-night': { name: 'The Longest Night', about: 'You’re at the big tree. Press A and put the top on, then talk to everybody to light the lamps.' },
  'christmas-dinner': { name: 'Christmas Dinner', about: 'You’re at the table in the café. Press A to pull a cracker. The worst joke is the best.' },
  'waking-the-trees': { name: 'Waking the Trees', about: 'You’re by the fruit trees. Press A, listen to the knocks, and knock the same back.' },
  'pancake-race': { name: 'The Pancake Race', about: 'You’re at the pans. Press A, choose one, and flip your pancake at each chalk mark.' },
  'clocks-forward': { name: 'The Clocks Go Forward', about: 'You’re at the cooker clock in your kitchen. Press A to put it on, then find the others.' },
  'egg-hunt': { name: 'The Egg Hunt', about: 'You’re at the rug on the high street. Press A, and hide the eggs where each of them will look.' },
  // Your own house, and what other people have thrown out.
  'home-job': { name: 'Something broken at home', about: 'You’re beside it. Press A to look into it, and A again to measure it. Then print it upstairs.' },
  'housewarming': { name: 'The housewarming', about: 'Everybody’s round. Press A to say hello, and go down to the kitchen to see the rest of them.' },
  'kerb': { name: 'Something on the kerb', about: 'It’s kerb day. Press A to pick it up, and take it home to the bench in your room.' },
  'workbench': { name: 'Something to take apart', about: 'You’re at the bench in your room. Press A, take off what comes away, and say why it broke.' },
} as const

export type MomentId = keyof typeof MOMENTS
