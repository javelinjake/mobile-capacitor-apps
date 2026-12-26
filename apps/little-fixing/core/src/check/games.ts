import type { Village } from '../rules/types'
import { CLAW, DUCKS, HOOK_A_DUCK, NUMBERS } from '../games'

type Claw = Pick<typeof CLAW, 'across' | 'back' | 'spots' | 'bear' | 'reach' | 'eggs' | 'finishes' | 'holds' | 'slips' | 'edgeSlips'>

/** The two games on the pier: every duck can be told from the others, and everything in the case can be got at and won. */
export function checkGames({ finishes }: Village, claw: Claw = CLAW, ducks: readonly { id: string, name: string }[] = DUCKS): string[] {
  const all = [...claw.spots, claw.bear]
  const sold = finishes.filter(({ costs }) => costs !== undefined).length
  // A duck and a card can each be in there as well.
  const most = claw.eggs + Math.min(claw.finishes, sold) + 2
  const names = ducks.map(({ name }) => name)
  const worst = Math.min(...Object.values(claw.holds)) - Math.max(...Object.values(claw.slips)) - claw.edgeSlips
  return [
    ...ducks.filter(({ id }) => !id.startsWith('duck-')).map(({ name }) => `${name} is kept with everything you find, so the id has to start with “duck-”`),
    ...names.filter((name, index) => names.indexOf(name) !== index).map(name => `Two ducks are called ${name}`),
    ...HOOK_A_DUCK.insteadOf.includes('egg') ? [] : ['Hook a duck has nothing to put under a duck whose prize has nowhere to go'],
    ...NUMBERS.length === new Set(NUMBERS).size ? [] : ['Two numbers under the ducks win the same thing'],
    ...all.filter(([across, back]) => across < 0 || across >= claw.across || back < 0 || back >= claw.back).map(([across, back]) => `Nothing can be got at ${across} along and ${back} back in the claw’s case`),
    ...all.flatMap(([across, back], index) => all.slice(index + 1).filter(other => other[1] === back && Math.abs(other[0] - across) <= claw.reach * 2).map(other => `The claw could close on two things at once, at ${across} and ${other[0]} along and ${back} back`)),
    ...most > claw.spots.length ? [`There are ${claw.spots.length} spots in the claw’s case, and up to ${most} things to put on them`] : [],
    ...worst > 0 ? [] : ['There is something in the claw’s case that the worst finger can never win'],
  ]
}
