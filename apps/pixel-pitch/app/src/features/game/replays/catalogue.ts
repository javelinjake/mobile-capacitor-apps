import type { Finish } from './moves'
import type { KitName, Look } from './players'
import { createRng } from '@ld/utils/random/rng'
import { kits } from './players'

// The 27 play families agreed in the master plan, three sequences each. Only the
// prototype's three scenes are drawn so far. M1 and M4 register the rest here.
export interface Family { name: string, variations: readonly string[], scenes?: readonly Finish[] }

export const families: readonly Family[] = [
  { name: 'Prototype', variations: ['Goal', 'Save', 'Near miss'], scenes: ['goal', 'save', 'post'] },
  { name: 'Tap-in', variations: ['Byline cutback', 'Low cross across goal', 'Near-post run ahead of defender'] },
  { name: 'Curler', variations: ['Cut inside and bend far corner', 'Turn at edge of area', 'Curl in off the upright'] },
  { name: 'Toe poke', variations: ['Tight angle at near post', 'Loose ball in a crowd', 'Between defender’s legs'] },
  { name: 'Volley', variations: ['First-time cross', 'Dropping clearance', 'Half-volley from a bounce'] },
  { name: 'Solo run', variations: ['Beat an advancing defender', 'Slalom between two players', 'Round the keeper'] },
  { name: 'Rebound', variations: ['Keeper parry', 'Return off the post', 'Blocked shot recovered'] },
  { name: 'Deflection', variations: ['Defender’s boot', 'Glancing shoulder', 'Wrong-footed keeper from a ricochet'] },
  { name: 'Free kick', variations: ['Over the wall', 'Around the wall', 'Low shot beneath the wall'] },
  { name: 'Penalty', variations: ['Keeper sent the wrong way', 'High into the corner', 'Firm shot through the middle'] },
  { name: 'Keeper error', variations: ['Spilled catch', 'Fumbled ground shot', 'Miscontrolled back-pass'] },
  { name: 'Long shot', variations: ['Rising drive', 'Skidding low shot', 'Dipping strike from distance'] },
  { name: 'Chip', variations: ['Onrushing keeper', 'Tight-angle lob', 'Lifted over a diving goalkeeper'] },
  { name: 'Backheel', variations: ['Near-post flick', 'Short corner routine', 'Improvised finish in a scramble'] },
  { name: 'Corner', variations: ['Near-post finish', 'Short corner and strike', 'Crowded goalmouth scramble'] },
  { name: 'Own goal', variations: ['Failed clearance', 'Sliding interception', 'Deflected cross'] },
  { name: 'Diving save', variations: ['Low across goal', 'Mid-height full stretch', 'Powerful near-post drive'] },
  { name: 'Fingertip save', variations: ['Over the bar', 'Around the far post', 'Tipped onto the upright'] },
  { name: 'Double save', variations: ['Parry and rebound', 'Legs followed by smother', 'Two different attackers'] },
  { name: 'Smother', variations: ['One-on-one', 'Through ball intercepted', 'Heavy touch collected'] },
  { name: 'Claim', variations: ['High cross', 'Crowded corner', 'Lofted free kick'] },
  { name: 'Wide', variations: ['Across goal', 'Dragged near post', 'Curl just beyond the far post'] },
  { name: 'Over', variations: ['Rising long shot', 'Volley over', 'Close-range lift'] },
  { name: 'Post', variations: ['Outside of upright', 'Inside post and out', 'Rebound across the goalmouth'] },
  { name: 'Crossbar', variations: ['Straight down and out', 'Up and over', 'Return into the area'] },
  { name: 'Blocked', variations: ['Sliding defender', 'Standing block', 'Last-ditch goal-line clearance'] },
  { name: 'Scuffed', variations: ['Weak contact', 'Mis-hit bouncing ball', 'Loss of balance when shooting'] },
  { name: 'Rounded keeper', variations: ['Angle becomes too tight', 'Side netting', 'Open-goal miss'] },
]

export interface Presentation { side: 1 | -1, look: Look }

// The same seed always gives the same flank and a pair of shirts that differ.
export function seededPresentation(seed: string, shadows = true): Presentation {
  const rng = createRng(`replay-presentation:${seed}`)
  const names = Object.keys(kits).sort() as KitName[]
  const home = rng.pick(names)
  const away = rng.pick(names.filter(name => name !== home))
  return { side: rng.next() < 0.5 ? 1 : -1, look: { home, away, shadows } }
}
