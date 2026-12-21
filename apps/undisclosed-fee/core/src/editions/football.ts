import type { Edition } from '../edition'
import { editionConfig } from './base'

// The football edition: the first Undisclosed Fee. Its topics, who can be an answer, and every word and joke (the
// numbers are every edition's, in `base.ts`). Import it by its own path (`@ld/undisclosed-fee-core/editions/football`),
// never through the package's index: one sport's words must not ship in another sport's app.

const config = editionConfig({
  bands: {
    'marquee': 'Marquee signing',
    'big-money': 'Big money',
    'solid': 'Solid buy',
    'bargain': 'Bargain',
    'steal': 'Steal',
    'free': 'Free transfer',
  },
  panicLabel: 'Panic buy',
  storyLines: {
    'same-shout-two': ['{names} both', 'went {short}. {fee} each.'],
    'same-shout-many': ['{names} all', 'went {short}. {fee} each.'],
    'same-miss-two': ['{names} both', 'went {short}. {tag}. {fee} each.'],
    'same-miss-many': ['{names} all', 'went {short}. {tag}. {fee} each.'],
    'great-minds': ['All {count} of you', 'said {short}. Nobody is special.'],
    'free-transfer': ['{name}. Free transfer.', '{short}. Nobody saw that coming.'],
    'bargain': ['{name} found', '{person} for {fee}.'],
    'splashed': ['{name} spent {fee}.', 'Someone hide the chequebook.'],
    'panic-many': ['{name} made {count} panic buys.', '{fee} on nothing.'],
    'panic-skip': ['{name} let the intern sign question {question}.', '{joke} {fee} panic buy.'],
    'panic-timeout': ['{name} froze on question {question}.', '{joke} {fee} panic buy.'],
    'panic-wrong': ['{name} went {short} on question {question}.', '{joke} {fee}.'],
    'lone-wolf': ['Only {name}', 'had an answer for question {question}.'],
    'top-last-day': ['{name} goes top', 'on the last day.'],
    'top-day-left': ['{name} goes top', 'with a day left.'],
    'top-days-left': ['{name} goes top', 'with {count} days left.'],
    'on-a-run': ['{name} has won', '{count} days running.'],
  },
  misses: {
    'late': {
      tag: 'Fax late',
      lines: [
        'The fax didn\'t arrive.',
        'Deadline missed. Paperwork still on the desk.',
        'The deal collapsed at the last minute.',
        'Sat in the car park until the window shut.',
        'Agent stopped answering the phone.',
      ],
    },
    'intern': {
      tag: 'Intern',
      lines: [
        'Let the intern do the deal. It was a disaster.',
        'Left it to the intern. The intern panicked.',
        'The intern signed his mate from five-a-side.',
        'Work experience kid had the chequebook.',
        'The intern faxed the wrong club.',
      ],
    },
    'wrong-job': {
      tag: 'Wrong job',
      lines: [
        'That\'s {picked}. The brief said {wanted}.',
        'Great CV. Wrong job.',
        'Unveiled at the press conference. Wrong job.',
      ],
    },
    'wrong-question': {
      tag: 'Mix-up',
      lines: [
        'Right name, wrong question. Try {question}.',
        'Great signing. For {question}.',
        'Filed under the wrong question. That was {question}.',
      ],
    },
    'big-name': {
      tag: 'Vanity',
      lines: [
        'Signed for the shirt sales.',
        'Big name, wrong brief.',
        'The marketing team loved it. Nobody else did.',
        'Bought the name on the back of the shirt.',
      ],
    },
    'flop': {
      tag: 'Flop',
      lines: [
        'Failed the medical.',
        'Signed off a highlights video.',
        'That transfer was way off target.',
        'Scouted on a video game.',
        'The agent\'s cousin, by the look of it.',
      ],
    },
    'joint-bid': {
      tag: 'Joint bid',
      lines: [
        'Same mistake as {mates}.',
        'Joint bid with {mates}. Joint flop.',
        '{mates} fell for it too.',
      ],
    },
  },
})

export const football: Edition = {
  id: 'football',
  topics: [
    { id: 'premier-league', label: 'Premier League' },
    { id: '90s-football', label: '90s football' },
    { id: 'world-cups', label: 'World Cups' },
    { id: 'european-nights', label: 'European nights' },
    { id: 'england', label: 'England' },
    { id: 'managers', label: 'Managers' },
    { id: 'cult-heroes', label: 'Cult heroes' },
  ],
  roles: [
    { id: 'player', label: 'Player', singular: 'player', plural: 'players' },
    { id: 'manager', label: 'Manager', singular: 'manager', plural: 'managers' },
  ],
  config,
  copy: {
    screens: {
      tagline: 'The daily football quiz where cheap wins',
      pitch: '{count} football questions a day. Any right answer counts. The obvious one costs {dearest}. The one nobody thinks of is a {cheapest}.',
      cheapestStat: 'Free transfers',
    },
    push: {
      matePlayed: '{name} is in at {fee}. Beat that.',
      teaser: '{name} found {what} on question {question}. Can you?',
      teaserFree: 'a free transfer',
      teaserSteal: 'a steal',
      lastOneIn: 'Everyone\'s played except you. They\'re waiting.',
      knockedOffTop: '{name} just undercut you by {fee}.',
      fullTime: 'Deadline day. {winners} {verb} the day.',
      fullTimeSpent: 'Deadline day. {winners} {verb} the day, {name} spent {fee}.',
      todaysFive: 'Today\'s five are in. Window\'s open.',
      eveningReminder: '{left} left. Don\'t hand them {fee}.',
      weeklyResult: '{winners} {verb} the week in {league}. New table today.',
      nudge: '{name} says get your signings in.',
      answerAcceptedTitle: 'Answer accepted',
      answerAccepted: 'Your answer to question {question} counts after all. Your total is now {fee}.',
    },
  },
}
