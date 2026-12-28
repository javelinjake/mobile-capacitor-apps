import type { Showing } from '../rules/neat'
import type { Mistake, Part, Village } from '../rules/types'
import type { Looks, Says } from '../story/mistakes/types'
import { canShow } from '../bench/mistakes'
import { everyPart } from '../rules/items'
import { wentWrong } from '../story/bench-more'
import { goesBackwards, mistakeWords } from '../story/mistakes'

/** Whether there is something to see, and something to say, for everything that can go wrong with every part in the game. */

const IN_WORDS: Record<Showing, string> = { 'droops': 'droops', 'too-tight': 'is too tight', 'too-loose': 'is too loose', 'snapped': 'snaps', 'sticks-out': 'has a bit sticking out', 'backwards': 'goes backwards' }
/** These happen while whoever asked is looking at it, so they have something to say. What gears do is told by the board they are on. */
const SAID: Showing[] = ['snapped', 'sticks-out']

function checkPart(part: Part, looks: Looks = {}, says: Says = {}): string[] {
  const { name, who, gears, comesFrom } = part
  const can = canShow(part)
  const seen = Object.keys(looks) as Showing[]
  const heard = Object.keys(says) as Mistake[]
  return [
    ...can.filter(showing => !looks[showing]).map(showing => `${name} has nothing to see when it ${IN_WORDS[showing]}`),
    // Nobody is there to see what came in a letter go in. What came of it is all on the postcard.
    ...comesFrom === 'letter' ? [] : SAID.filter(showing => can.includes(showing) && !heard.includes(showing as Mistake)).map(showing => `${name}: ${who} has nothing to say when it ${IN_WORDS[showing]}`),
    ...can.includes('backwards') && comesFrom !== 'letter' && !says.backwards && !goesBackwards[gears ?? ''] ? [`${name}: nobody has said what happens when it ${IN_WORDS.backwards}`] : [],
    ...[...new Set([...seen, ...heard])].filter(showing => !can.includes(showing)).map(showing => `${name} has words for when it ${IN_WORDS[showing]}, and it never does`),
    ...heard.filter(showing => says[showing]!.who !== who).map(showing => `${name} is for ${who}, and it is ${says[showing]!.who ?? 'nobody'} who says so when it ${IN_WORDS[showing]}`),
  ]
}

export function checkMistakes(village: Village, looks: Record<string, Looks> = mistakeWords, says: Record<string, Says> = wentWrong): string[] {
  const parts = everyPart(village)
  const known = new Set(parts.map(({ id }) => id))
  return [
    ...parts.flatMap(part => checkPart(part, looks[part.id], says[part.id])),
    ...[...new Set([...Object.keys(looks), ...Object.keys(says)])].filter(id => !known.has(id)).map(id => `“${id}” has words for when it goes wrong, and is not a part`),
  ]
}
