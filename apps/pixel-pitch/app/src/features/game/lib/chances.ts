import type { Chance, ChanceKind, GameConfig } from '@ld/pixel-pitch-core'

export const CHANCE_NAME: Record<ChanceKind, string> = { penalty: 'Penalty', freekick: 'Free kick', dribble: 'Run at goal', save: 'Save' }

/** What the player has to do for each kind, in a line. */
export function chanceHow(kind: ChanceKind, moments: Pick<GameConfig['moments'], 'freeKickPoints' | 'dribbleDefenders'>) {
  if (kind === 'penalty')
    return 'One penalty. Tap when the ball is where you want to shoot, away from the keeper.'
  if (kind === 'freekick')
    return `One free kick over the wall, aimed at the top corner. Strike when the aim is over the yellow target: ${moments.freeKickPoints === 3 ? 'right on it' : 'on it or close to it'} beats the keeper, and past the post is wide.`
  if (kind === 'dribble')
    return `Beat ${moments.dribbleDefenders} defenders and you score. Tap left or right to change lane before each one reaches you.`
  return 'One shot at your goal. Tap the ball before it crosses the line.'
}

/** The score if the moment goes in (or, for a save, is kept out). */
function scoreAfter(chance: Chance) {
  return chance.kind === 'save' ? [chance.goalsFor, chance.goalsAgainst - 1] : [chance.goalsFor + 1, chance.goalsAgainst]
}

/** What scoring would do to the match, in words. */
export function chanceStakes(chance: Chance) {
  const after = scoreAfter(chance)
  const result = after[0] > after[1] ? 'a win' : after[0] === after[1] ? 'a draw' : 'a closer loss'
  return `${chance.goalsFor}–${chance.goalsAgainst} now. ${chance.kind === 'save' ? 'Keep it out' : 'Score'} and it is ${after[0]}–${after[1]}, ${result}.`
}

/** A missed moment, told as what it would have been: the tackle at the last, and the score it would have made. */
export function chanceMissLine(chance: Chance) {
  const [ours, theirs] = scoreAfter(chance)
  const would = `${ours}–${theirs}`
  if (chance.kind === 'dribble')
    return `Tackled on the run. Get past every defender and it was ${would}.`
  if (chance.kind === 'penalty')
    return `No goal. Score that penalty and it was ${would}.`
  if (chance.kind === 'freekick')
    return `Not in the corner. Put it there and it was ${would}.`
  return `It went in. Keep it out and it was ${would}.`
}
