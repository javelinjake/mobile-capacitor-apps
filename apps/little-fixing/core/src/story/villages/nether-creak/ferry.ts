import type { Line } from '../../types'
import type { When } from '../../when'
import { tell, voice } from '../../say'
import { after, before, not, seen } from '../../when'

const osk = voice('Osk')

/** Something Osk says as you get on. Once each, first things first. `isBack` is on the way back from the mill, or only on the way there. */
interface Chatter { id: string, isBack?: boolean, when?: When, says: Line[] }

export const chatter: Chatter[] = [
  { id: 'ferry-first', isBack: false, when: before('ferry-winder'), says: [osk('Hands inside the ferry, please. That’s the only rule. I made it up this morning.')] },
  { id: 'ferry-plank', isBack: false, when: not(seen('the-other-bank')), says: [osk('There’s a plank for the last yard. I don’t land over there. It’s a long story. It’s mostly a gate.')] },
  { id: 'ferry-round', when: before('oar-collar'), says: [osk('We go round once in the middle. I used to say sorry for that. Now I say it’s for the view.')] },
  { id: 'ferry-wave', isBack: true, when: before('ferry-winder'), says: [osk('I saw you wave. I gave it a minute. You don’t want to look too keen, in a ferry.')] },
  { id: 'ferry-itself', when: after('ferry-winder'), says: [osk('Off you go. I’ll wave you off here, and then I’ll wave you in over there. It’s the same wave.')] },
  { id: 'ferry-landed', isBack: false, when: seen('the-other-bank'), says: [osk('It goes right up to the side now. I still check there’s a plank.')] },
  { id: 'ferry-bored', says: [osk('People ask if it gets dull, going back and forth. Not at all. Some days I go forth and back.')] },
  { id: 'ferry-frogs', when: before('mill-wheel'), says: [osk('Don’t look now, there’s a frog. Did you look? You’ve put me off. I’ll have to start again.')] },
]

/** Osk is having lunch, or looking at frogs. */
export const noFerry: Line[] = [tell('The ferry’s tied up. It’s only a ferry when Osk’s on it. There’s a bridge, but nobody’s told you that.')]
