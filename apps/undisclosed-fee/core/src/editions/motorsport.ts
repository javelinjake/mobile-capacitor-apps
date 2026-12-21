import type { Edition } from '../edition'
import { editionConfig } from './base'

// The motorsport edition, launching with the Formula One World Championship (1950 on). The game and its numbers are
// football's (`base.ts`): the same fees, the same window. Only the words are motorsport's, and all of them are in this
// file. An answer can be a driver, a team boss, a team (a constructor) or a circuit. Import it by its own path
// (`@ld/undisclosed-fee-core/editions/motorsport`), never through the package's index.
//
// Trademarks: never "F1" or "Formula 1" as a name for the app. The championship is named only as a fact in a question.

const config = editionConfig({
  bands: {
    'marquee': 'Marquee signing',
    'big-money': 'Big money',
    'solid': 'Solid buy',
    'bargain': 'Bargain',
    'steal': 'Steal',
    'free': 'Test driver',
  },
  panicLabel: 'Panic buy',
  storyLines: {
    'same-shout-two': ['{names} both', 'went {short}. {fee} each.'],
    'same-shout-many': ['{names} all', 'went {short}. {fee} each.'],
    'same-miss-two': ['{names} both', 'went {short}. {tag}. {fee} each.'],
    'same-miss-many': ['{names} all', 'went {short}. {tag}. {fee} each.'],
    'great-minds': ['All {count} of you', 'said {short}. Nobody is special.'],
    'free-transfer': ['{name}. Test driver.', '{short}. Nobody saw that coming.'],
    'bargain': ['{name} found', '{person} for {fee}.'],
    'splashed': ['{name} spent {fee}.', 'So much for the cost cap.'],
    'panic-many': ['{name} made {count} panic buys.', '{fee} on nothing.'],
    'panic-skip': ['{name} let the intern sign question {question}.', '{joke} {fee} panic buy.'],
    'panic-timeout': ['{name} stalled on the grid at question {question}.', '{joke} {fee} panic buy.'],
    'panic-wrong': ['{name} went {short} on question {question}.', '{joke} {fee}.'],
    'lone-wolf': ['Only {name}', 'had an answer for question {question}.'],
    'top-last-day': ['{name} takes the lead', 'on the last day.'],
    'top-day-left': ['{name} takes the lead', 'with a day left.'],
    'top-days-left': ['{name} takes the lead', 'with {count} days left.'],
    'on-a-run': ['{name} has won', '{count} days running.'],
  },
  misses: {
    'late': {
      tag: 'Stalled',
      lines: [
        'Stalled on the grid.',
        'Out of fuel on the last lap.',
        'The contract was still in the motorhome when the window shut.',
        'Missed the weigh bridge. Disqualified.',
        'Pit wall stopped answering the radio.',
      ],
    },
    'intern': {
      tag: 'Intern',
      lines: [
        'Let the intern do the deal. It was a disaster.',
        'Left it to the intern. The intern panicked.',
        'The intern signed his mate from karting.',
        'Work experience kid had the chequebook.',
        'The intern rang the wrong team.',
      ],
    },
    'wrong-job': {
      tag: 'Wrong job',
      lines: [
        'That\'s {picked}. The brief said {wanted}.',
        'Great CV. Wrong job.',
        'Unveiled at the launch. Wrong job.',
      ],
    },
    'wrong-question': {
      tag: 'Mix-up',
      lines: [
        'Right name, wrong question. Try {question}.',
        'Great signing. For {question}.',
        'Wrong garage. That was {question}.',
      ],
    },
    'big-name': {
      tag: 'Vanity',
      lines: [
        'Signed for the sponsors.',
        'Big name. Wrong year.',
        'The marketing team loved it. Nobody else did.',
        'Signed to sell caps in the paddock.',
      ],
    },
    'flop': {
      tag: 'Flop',
      lines: [
        'Box, box. Wrong answer.',
        'Track limits. Deleted.',
        'Into the gravel at the first corner.',
        'Failed scrutineering.',
        'A pay driver, by the look of it.',
      ],
    },
    'joint-bid': {
      tag: 'Joint bid',
      lines: [
        'Same mistake as {mates}.',
        'Joint bid with {mates}. Joint flop.',
        '{mates} fell for it too. Pile-up at turn one.',
      ],
    },
  },
})

export const motorsport: Edition = {
  id: 'motorsport',
  topics: [
    { id: 'champions', label: 'Champions' },
    { id: 'race-winners', label: 'Race winners' },
    { id: 'teams', label: 'Teams' },
    { id: 'circuits', label: 'Circuits' },
    { id: 'british', label: 'British drivers' },
    { id: 'golden-era', label: '1950 to 1979' },
    { id: 'turbo-and-v10', label: '1980 to 2005' },
    { id: 'modern', label: '2006 onwards' },
    { id: 'team-bosses', label: 'Team bosses' },
    { id: 'cult-heroes', label: 'Cult heroes' },
  ],
  roles: [
    { id: 'driver', label: 'Driver', singular: 'driver', plural: 'drivers' },
    { id: 'boss', label: 'Team boss', singular: 'team boss', plural: 'team bosses' },
    { id: 'team', label: 'Team', singular: 'team', plural: 'teams', sayWhole: true },
    { id: 'circuit', label: 'Circuit', singular: 'circuit', plural: 'circuits', sayWhole: true },
  ],
  config,
  copy: {
    screens: {
      tagline: 'The daily motorsport quiz where cheap wins',
      pitch: '{count} motorsport questions a day. Any right answer counts. The obvious one costs {dearest}. The one nobody thinks of is a {cheapest}.',
      cheapestStat: 'Test drivers',
      credits: [
        'Unofficial. Not connected with Formula One, the FIA or any team.',
        'Facts from Wikipedia and Wikidata. Wikipedia text is CC BY-SA 4.0.',
      ],
    },
    push: {
      matePlayed: '{name} is in at {fee}. Beat that.',
      teaser: '{name} found {what} on question {question}. Can you?',
      teaserFree: 'a test driver',
      teaserSteal: 'a steal',
      lastOneIn: 'Everyone\'s played except you. They\'re on the grid.',
      knockedOffTop: '{name} just undercut you by {fee}.',
      fullTime: 'Chequered flag. {winners} {verb} the day.',
      fullTimeSpent: 'Chequered flag. {winners} {verb} the day, {name} spent {fee}.',
      todaysFive: 'Lights out. Today\'s five are live.',
      eveningReminder: '{left} left. Don\'t hand them {fee}.',
      weeklyResult: '{winners} {verb} the week in {league}. New table today.',
      nudge: '{name} says get your signings in.',
      answerAcceptedTitle: 'Answer accepted',
      answerAccepted: 'Your answer to question {question} counts after all. Your total is now {fee}.',
    },
  },
}
