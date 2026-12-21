/**
 * What each main screen is for: two lines for the pop-up on the first visit, and a few short sections for "See more"
 * and the screen's "i" button. The league and the squad have their own longer help, built from the live numbers.
 */

export type ScreenId
  = | 'club' | 'packs' | 'squad' | 'arcade' | 'league' | 'cups' | 'crews' | 'stadium' | 'grounds'
    | 'goals' | 'shop' | 'chances' | 'transfers' | 'academy' | 'gauntlet'

export interface ScreenHelp {
  title: string
  /** The pop-up's two lines. */
  short: string
  /** "See more": a heading and a line or two each. Empty where the screen has its own help (`league`, `squad`). */
  more: ReadonlyArray<{ heading: string, text: string }>
}

export const SCREEN_HELP: Record<ScreenId, ScreenHelp> = {
  club: {
    title: 'Your club',
    short: 'Your home screen: the next match, what is ready to collect, and the quest with your next reward.',
    more: [
      { heading: 'Matches', text: 'League matches kick off on a timer and play themselves with the line-up you leave. Kick off now plays the next one straight away when it is free.' },
      { heading: 'Quests', text: 'One quest at a time. Do it, then claim it here for coins, gems or packs.' },
      { heading: 'While you are away', text: 'Your stadium earns coins and the arcade tray fills with tokens. Collect them here.' },
      { heading: 'Login streak', text: 'A reward for each day you come back, seven days in a row.' },
    ],
  },
  packs: {
    title: 'Packs',
    short: 'Open packs to sign players, three to a pack. New players join your bench; a player you already have adds a copy.',
    more: [
      { heading: 'Your shelf', text: 'Club packs land on your shelf over time, and there is a free pack every day. Open them when you like.' },
      { heading: 'Player offers', text: 'Sign three players for coins, or three for one position with arcade tokens. You see who they are before you pay.' },
      { heading: 'Copies and stars', text: 'Spare copies of a player merge into the next star, which adds to his rating.' },
      { heading: 'Transfer list', text: 'New players every day, just for your club. Buy the one you want with coins.' },
    ],
  },
  squad: {
    title: 'Squad',
    short: 'Pick your five and a formation. The line-up you leave plays every league match.',
    more: [],
  },
  arcade: {
    title: 'Arcade',
    short: 'Mini games, one energy a play. Your score wins tokens for position offers.',
    more: [
      { heading: 'Energy', text: 'Each play costs one energy, and energy comes back one at a time.' },
      { heading: 'Today\'s game', text: 'One game a day pays extra tokens.' },
      { heading: 'Medals', text: 'Bronze, silver and gold each pay once in every league: coins, tokens, then gems.' },
      { heading: 'The tray', text: 'Tokens also fill the arcade tray while you are away. Collect them on the Club screen.' },
    ],
  },
  league: {
    title: 'The league',
    short: 'Win points to go up. Reach the target and you are promoted. There is no relegation.',
    more: [],
  },
  cups: {
    title: 'Cups',
    short: 'Knockout cups beside the league: a tie a day. Win every round to lift the cup and its rewards.',
    more: [
      { heading: 'Ties', text: 'Play today\'s tie when you like. Not played today, it is played for you tonight.' },
      { heading: 'The All-Comers Cup', text: 'A cup with its own rule for the line-up, open from the higher leagues.' },
    ],
  },
  crews: {
    title: 'Crews',
    short: 'Team up with friends in a crew. Beat the Super Computer together and take on other crews.',
    more: [
      { heading: 'Joining', text: 'Start a crew and share the invite, or join a friend\'s.' },
      { heading: 'Crew Clash', text: 'Your crew against another, over a week of matches and arcade days, for a chest at the end.' },
    ],
  },
  stadium: {
    title: 'Your stadium',
    short: 'Build the stands to earn more coins every hour. One build at a time, and each takes a while to go up.',
    more: [
      { heading: 'Stands', text: 'Build them in any order. Each level adds coins an hour.' },
      { heading: 'Corners', text: 'The corners fill in by themselves between two stands.' },
      { heading: 'Collecting', text: 'Coins pile up while you are away, up to a limit. A build collects them first and spends them.' },
    ],
  },
  grounds: {
    title: 'Club grounds',
    short: 'Buildings that make your club better. They open as you go up the leagues.',
    more: [
      { heading: 'One at a time', text: 'Grounds and stands share one build slot: one thing goes up at a time.' },
      { heading: 'Locked buildings', text: 'Tap a locked building to see what it does and which league it opens in.' },
    ],
  },
  goals: {
    title: 'Goals',
    short: 'Three goals a day, each paying a reward. Every goal you finish also earns League Pass XP.',
    more: [
      { heading: 'Daily goals', text: 'New goals every day. Each one takes you to where it is done.' },
      { heading: 'League Pass', text: 'XP from goals climbs the Pass tiers, each with a reward to claim.' },
    ],
  },
  shop: {
    title: 'Shop',
    short: 'Gems, the League Pass and kits.',
    more: [
      { heading: 'Gems', text: 'Gems pay for extra arcade plays and for kicking off early. You also earn them from goals, medals and the login streak.' },
      { heading: 'League Pass', text: 'The premium track adds a reward on every tier of the Pass this season.' },
    ],
  },
  chances: {
    title: 'Big Chances',
    short: 'A league match you miss that ends level or a goal down banks a Big Chance. Score it to move the result up.',
    more: [
      { heading: 'Playing one', text: 'Each is one short moment from that match: a penalty, a free kick, a run at goal or a save.' },
      { heading: 'What it changes', text: 'Score it and a draw becomes a win, or a one-goal loss a draw, with the points.' },
    ],
  },
  transfers: {
    title: 'Transfer list',
    short: 'New players every day, just for your club. Buy the one you want with coins.',
    more: [
      { heading: 'Copies', text: 'A player you already have joins as a copy, towards his next star.' },
    ],
  },
  gauntlet: {
    title: 'The Gauntlet',
    short: 'Climb three ladders of matches this week, each rung a harder side. Matches play in real time and cannot be skipped: start a run, then leave it going and come back.',
    more: [
      { heading: 'Real time', text: 'Each match plays out on the clock and cannot be tapped through. The next kicks off by itself, so the climb goes on while you do other things.' },
      { heading: 'Your moment', text: 'Every match has one moment for you to take. If you are away, it is let go.' },
      { heading: 'The ladders', text: 'Mixed takes any five. Nations wants five from one nation, and Clubs five from one album team.' },
      { heading: 'Rewards', text: 'A rung pays the first time you win it each week, and chests along the way are yours for good. A new week starts every Monday.' },
    ],
  },
  academy: {
    title: 'Youth Academy',
    short: 'A new intake of young players arrives on its own. Sign one from each intake, free.',
    more: [
      { heading: 'Better intakes', text: 'Building the Academy up brings better young players.' },
    ],
  },
}

/** The main screen at this location, or null on a screen with no pop-up (a match, a game, a sheet of its own). */
export function screenAt(pathname: string, search: URLSearchParams): ScreenId | null {
  switch (pathname) {
    case '/club': return 'club'
    case '/packs': return 'packs'
    // The first visit after the debut has its own sheet.
    case '/squad': return search.has('first') ? null : 'squad'
    case '/arcade': return 'arcade'
    case '/league':
      if (search.get('view') === 'crew')
        return 'crews'
      return search.get('tab') === 'cups' ? 'cups' : 'league'
    case '/stadium': return search.get('tab') === 'grounds' ? 'grounds' : 'stadium'
    case '/goals': return 'goals'
    case '/shop': return 'shop'
    case '/chances': return 'chances'
    case '/transfers': return 'transfers'
    case '/academy': return 'academy'
    case '/gauntlet': return 'gauntlet'
    default: return null
  }
}
