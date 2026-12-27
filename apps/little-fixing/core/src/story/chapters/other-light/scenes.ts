import type { Scene } from '../../types'
import { monthOf } from '../../../rules/calendar'
import { isForJob } from '../../../rules/jobs'
import { FOR_THE_SKERRY, hasComeUp, isMerrinHere, isOtherLightOn, MEETING_MERRIN } from '../../../rules/other-light'
import { rules } from '../../../rules/village'
import { tell, voice } from '../../say'
import { after } from '../../when'

const bex = voice('Bex')
const ida = voice('Ida')
const wren = voice('Wren')

/** Half an hour after the last of the daylight, whatever month it is. */
export const properlyDark = (day: number) => rules.daylight[monthOf(day)].blueFrom + 30

/** From a light nobody was expecting to a boat, in the order they come. */
export const scenes: Scene[] = [
  {
    id: 'another-light',
    rooms: ['lens-room'],
    cast: ['Wren', 'Ida'],
    when: (_, save) => isOtherLightOn(save),
    leads: 'Wren’s seen something from the lens room',
    lastsUntil: properlyDark,
    says: [
      wren('There! No. Wait. Wait. THERE! Did you see it? It went on, and then it went off!'),
      tell('A long way out, past everything, there’s one small light. On. Off. On. It isn’t one of ours.'),
      wren('I thought it was a star. But stars don’t do it on purpose.'),
      ida('That’s the Skerry light. It’s across the water. It’s been dark for thirty years.'),
      ida('It’s on the old charts, under a thumbprint. I never thought to ask what the thumb was on.'),
      wren('It saw ours come on! It’s talking to us! What’s it SAYING?'),
      ida('I don’t know yet. But somebody’s gone to a lot of trouble. Come and see me about a shutter.'),
    ],
  },
  {
    id: 'answering',
    rooms: ['lens-room'],
    cast: ['Wren', 'Ida'],
    when: after('shutter-slats', 'shutter-handle'),
    leads: 'Wren wants a go of the shutter',
    lastsUntil: properlyDark,
    says: [
      wren('Can I do it? Can I? What do I say? I don’t know what it’s saying!'),
      ida('Then say what it said. Say it back, and see if it smiles. It works on babies.'),
      tell('Wren watches, and counts. Four short. Then one. You turn the handle. Clack, clack, clack, clack. Clack.'),
      tell('Nothing. It’s a long way for a light to go.'),
      tell('Then it comes back, exactly the same, and twice as fast.'),
      wren('It SMILED!'),
      ida('There’s something in my eye. It’s that lamp. It’s a very bright lamp.'),
    ],
  },
  {
    id: 'by-heart',
    rooms: ['kitchen'],
    cast: ['Bex'],
    when: (_, save) => hasComeUp(save, FOR_THE_SKERRY) && save.fitted[FOR_THE_SKERRY] === undefined,
    asks: FOR_THE_SKERRY,
    isByHeart: true,
    says: [
      bex('Noor’s painted a line on the jetty. Mags has washed the boat. Nobody’s asked what they’re coming for.'),
      bex('I keep thinking. All that wind, and one person. What’s the first thing that’d go?'),
      tell('You both look out of the window, at the garden gate.'),
      bex('You don’t need to measure it, do you? You could make that one with your eyes shut.'),
      tell('You’ve still got the drawing. It was the first thing you ever made here.'),
    ],
  },
  {
    id: MEETING_MERRIN,
    rooms: ['harbour'],
    cast: ['Merrin', 'Bex', 'Mags', 'Noor'],
    when: (_, save) => isMerrinHere(save) && save.carrying.some(isForJob(FOR_THE_SKERRY)),
    leads: 'There’s a small blue boat at the jetty',
    says: [tell('There’s a small blue boat at the jetty.')],
    opens: { kind: 'finale', village: 'other-light' },
  },
]
