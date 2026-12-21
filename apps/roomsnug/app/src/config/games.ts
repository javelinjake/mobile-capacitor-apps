import type { GameKind } from '@ld/roomsnug-core'
import { DEFAULT_CONFIG, GAME_KINDS, moduleOf } from '@ld/roomsnug-core'
import { andList, capitalised, durationWords, inWords, seconds } from '@/lib/words'

const { quiz, penalties, roastie, sounds, normal, claim, boot, tea, lost, wait, minute, doodle } = DEFAULT_CONFIG

/**
 * What the app says about each game: its name, the line in the lobby, the group it is listed under and the three
 * steps on its "how to play" card. Words only; the screens for each game are in `pages/room/game-screens.tsx`.
 */

export type GameGroup = 'quick' | 'loud' | 'draw' | 'skill' | 'together'

export const GROUPS: { id: GameGroup, title: string }[] = [
  { id: 'quick', title: 'Quick ones' },
  { id: 'loud', title: 'Out loud' },
  { id: 'draw', title: 'Draw and build' },
  { id: 'skill', title: 'Steady hands' },
  { id: 'together', title: 'All together' },
]

export interface GameInfo {
  title: string
  /** One line in the lobby: what the game asks of a player, so the host can pick one that suits the room. */
  detail: string
  group: GameGroup
  /** The "how to play" card before it starts: three short steps. */
  how: string[]
  /** The chip over its results. */
  resultsChip: string
}

/** How a multiplier reads: "counts double". */
const TIMES: Record<number, string> = { 2: 'double', 3: 'triple' }

export const GAME_INFO: Record<GameKind, GameInfo> = {
  quiz: {
    title: 'Quick Quiz',
    detail: 'Fastest right answer wins',
    group: 'quick',
    how: [`${capitalised(inWords(quiz.questionsPerGame))} questions, four answers each.`, 'Tap one. Your first tap is locked in.', `A right answer scores up to ${quiz.maxPoints}. The faster you are, the more you get.`],
    resultsChip: 'Scores',
  },
  penalties: {
    title: 'Penalties',
    detail: `Shooter against keeper, best of ${inWords(penalties.kicksEach)}. ${seconds(penalties.kickMs)} seconds a kick`,
    group: 'quick',
    how: ['You take turns to shoot and to keep goal.', `Shooting: pick one of ${inWords(penalties.columns * penalties.rows)} spots. In goal: pick a side to dive.`, 'If the keeper dives to your side of the goal, it is saved.'],
    resultsChip: 'Scores',
  },
  roastie: {
    title: 'The Last Roastie',
    detail: 'Pick a dish in secret. Clash and nobody eats',
    group: 'quick',
    how: ['A menu goes round. Talk it over, then pick a dish in secret.', 'Have a dish to yourself and its points are yours. If two of you go for it, nobody scores.', `${capitalised(inWords(roastie.rounds))} rounds. The last one counts ${TIMES[roastie.finalMultiplier] ?? `${roastie.finalMultiplier} times`}.`],
    resultsChip: 'Scores',
  },
  sounds: {
    title: 'Sounds Like Trouble',
    detail: 'Everyone makes a noise at once. Find who is making yours',
    group: 'loud',
    how: ['Your phone shows you a sound in secret. Someone else has the same one.', `On Go, everyone makes their sound at once for ${seconds(sounds.performMs)} seconds. Tap who you think is making yours.`, `+${sounds.rightPoints} for each right name, −${sounds.wrongPoints} for each wrong one. ${sounds.rounds} rounds.`],
    resultsChip: 'Scores',
  },
  normal: {
    title: 'Perfectly Normal Behaviour',
    detail: 'Talk it over. Slip your secret mission in without getting caught',
    group: 'loud',
    how: ['Everyone talks over the same problem. You each have a secret mission, like "get someone to say technically".', 'Pull it off without being caught, then tap "I did it". The room votes on every claim.', `+${normal.acceptedPoints} for a mission the room accepts, −${normal.rejectedPoints} for a claim it turns down.`],
    resultsChip: 'Scores',
  },
  picture: {
    title: 'Get in the Picture',
    detail: 'Pose for a photo with a secret brief. Take it with your own camera',
    group: 'loud',
    how: ['Everyone poses for the same photo, like a wedding. You each have a secret brief, like "get both feet off the floor".', 'Someone takes it with their own camera. The app never sees it.', 'Show it round. The room votes on each brief: pulled it off, or not quite.'],
    resultsChip: 'Scores',
  },
  claim: {
    title: 'The Insurance Claim',
    detail: `See the damage, then draw what caused it. ${seconds(claim.drawMs)} seconds`,
    group: 'draw',
    how: ['Everyone sees the same aftermath, like a smashed greenhouse.', `You have ${seconds(claim.drawMs)} seconds to draw what caused it. Then every claim goes round.`, `Vote for "I'd Pay That" and "I Have Further Questions". A point for each vote, +${claim.awardPoints} for winning one.`],
    resultsChip: 'Scores',
  },
  boot: {
    title: 'It\'ll Fit in the Boot',
    detail: 'Drag things into a car boot, then pass it on. Will it shut?',
    group: 'draw',
    how: ['Every car boot starts with a couple of things in it. Each pass you get something bigger to pack.', `You have ${seconds(boot.placeMs)} seconds. Drag it in and tap it to turn it. Then the boot moves to the next player.`, `+${boot.itemPoints} for everything you get below the lid, +${boot.shutPoints} for every boot you helped pack that shuts with everything in it.`],
    resultsChip: 'Scores',
  },
  tea: {
    title: 'Hold My Tea',
    detail: 'Carry a full cup on a bumpy bus. Tilt your phone to keep it level',
    group: 'skill',
    how: ['Hold your phone flat like a tray, with a cup of tea on it. Tilt to keep it level, or use your thumbs.', `A ${seconds(tea.rideMs)}-second bus ride: bends, potholes and braking. Road signs warn you ${durationWords(tea.signLeadMs)} ahead.`, 'Everyone has one Request Stop. It jolts the whole bus, you included. Most tea left wins.'],
    resultsChip: 'Tea left',
  },
  lost: {
    title: 'Lost Property Office',
    detail: 'Work the counter together. Describe it, find it, send it',
    group: 'together',
    how: ['Your phone has a customer who lost something, and a counter full of other people\'s lost things.', 'Describe what your customer wants out loud. Whoever has it taps it, then your name, to send it over.', `${capitalised(inWords(lost.shifts.length))} ${seconds(lost.shiftMs)}-second shifts. Serve as many as the room can, then beat it with more lookalikes.`],
    resultsChip: 'Shift over',
  },
  wait: {
    title: 'Wait for It…',
    detail: `Tap when the time is up. The clock hides after ${seconds(wait.clockShowMs)} seconds`,
    group: 'skill',
    how: [`You get a target, like 7.5 seconds. The clock shows for ${seconds(wait.clockShowMs)} seconds, then hides.`, 'Tap when you think the time is up. Closest to the target scores most.', `From round ${inWords(wait.distractFromRound + 1)}, someone gets a card to read out to put you off. Everyone else stays silent.`],
    resultsChip: 'Scores',
  },
  minute: {
    title: 'Define "In a Minute"',
    detail: 'Slide your answer, then guess where the room lands',
    group: 'loud',
    how: ['A question like "How long is in a minute?". Slide to your answer.', 'Then guess the room\'s middle answer: half said more, half said less.', `Closest guesses score ${andList(minute.guessPoints.map(String))}. Then argue about it.`],
    resultsChip: 'Scores',
  },
  doodle: {
    title: 'Doodle Relay',
    detail: 'Draw, pass it on, reveal the chain. Needs a steady finger',
    group: 'draw',
    how: [`You get ${seconds(doodle.promptMs)} seconds to read the prompt, then ${seconds(doodle.turnMs)} to draw.`, 'Then it is passed on, and you add to someone else\'s.', 'At the end, everyone votes for the winners.'],
    resultsChip: 'Awards',
  },
}

/** The games in lobby order: by group, then as listed in `GAME_KINDS`. */
export const GAMES_IN_ORDER: GameKind[] = GROUPS.flatMap(group => GAME_KINDS.filter(kind => GAME_INFO[kind].group === group.id))

/** The fewest players a game can start with. The room rules say the same and refuse a start below it. */
export const minPlayersOf = (kind: GameKind) => moduleOf(kind).minPlayers(DEFAULT_CONFIG)

/** A game this build knows. A newer room server may run one it does not. */
export const isKnownGame = (kind: string): kind is GameKind => (GAME_KINDS as readonly string[]).includes(kind)
