import type { VillagePerson, Who } from '../../../rules/types'
import type { Idle } from '../../people'
import { after, all, before, inMonths, not, seen, weatherIs } from '../../when'

const haveBeenUp = seen('the-view')
const isFinished = seen('great-wobbling-mended')
const isColdOut = inMonths('December', 'January', 'February')

/** What the three of them say when they do not need anything mended. The first three are fine from the day you arrive. */
export const people: Record<Extract<VillagePerson, 'Morwenna' | 'Stan' | 'Dot'>, Idle[]> = {
  Morwenna: [
    { says: 'I’ve been up that mountain eleven times today. I’ve been down it eleven times as well. I like to keep it even.' },
    { says: 'People ask what it is I’m humming. It’s the bit you know. I’ve never learnt the rest.' },
    { says: 'You get used to a sway. I went to my cousin’s once, on the flat. I fell over in the hall.' },
    { when: before('stilt-braces'), says: 'If I stand here, and the goat’s over there, that’s us about level. Nobody tell the goat.' },
    { when: all(after('ski-lift-gate'), before('stilt-braces')), says: 'Somebody went through that gate forty times this morning. They never got on the lift. I don’t blame them.' },
    { when: all(after('cable-car-strap'), not(haveBeenUp)), says: 'I told Stan that there’s a strap now. Stan said “Good, Dot’ll be pleased.” I told Dot. You can guess.' },
    { when: all(haveBeenUp, before('cable-car')), says: 'They held on to that strap, the pair of them, with all four hands. I hummed as loud as I could.' },
    { when: weatherIs('fog'), says: 'You can’t see the top today. It’s still there. I went up and checked.' },
    { when: isFinished, says: 'It’s dead still, and I’m still swaying. I think it was me the whole time, a little bit.' },
    { when: isFinished, says: 'That’s your basket, going over. Hmm hmm hmm. It’s got a cloth on. I tucked it in.' },
  ],
  Stan: [
    { says: 'We’re twins, Dot and me. I’m eleven minutes older. I spent them making sure that it was all right.' },
    { says: 'I’m fine with the leaning. It’s Dot who’s the nervous one. I only stand here so that Dot can stand there.' },
    { says: 'There’s a knack to carrying soup here. You put it in a mug, and you put the mug in your other hand.' },
    { when: before('picnic-box-latch'), says: 'I’ve never been up to the top. I’d love to. I couldn’t do that to Dot.' },
    { when: all(after('coat-hooks'), before('stilt-braces')), says: 'All the coats lean the same way. It looks as if somebody interesting’s just come in.' },
    { when: all(after('snow-shovel-edge'), isColdOut), says: 'I’ve cleared the deck, and the step, and the goat. The goat wasn’t snow. We’ve talked about it.' },
    { when: all(after('telescope-clamp'), not(haveBeenUp)), says: 'I looked at the top again this morning. It hadn’t moved. I looked for quite a long time, to be sure.' },
    { when: all(haveBeenUp, before('stilt-braces')), says: 'We only went up for each other’s sake. We’re going again at four. For each other’s sake.' },
    { when: isFinished, says: 'I put a full cup down, and walked off, and came back, and it was full. I had to have a sit.' },
    { when: isFinished, says: 'Dot asked me last night if I’d ever been nervous. I said no. I said “Have you?” Dot said no. So that’s that.' },
  ],
  Dot: [
    { says: 'Don’t say “lean” in front of Stan. We say it’s “feeling a bit left today”.' },
    { says: 'I’m not nervous. I’ve just always liked holding on to things. It’s a nice counter.' },
    { says: 'You soon learn which pocket to keep your marbles in. It’s whichever one’s downhill.' },
    { when: before('picnic-box-latch'), says: 'Thirty years we’ve lived under that mountain. I’d be up there like a shot. But there’s Stan to think of.' },
    { when: all(after('table-feet'), before('stilt-braces')), says: 'The tables stay where they are now. It’s only the customers. I’ve thought about feet for them as well.' },
    { when: all(after('cocoa-tap'), before('stilt-braces')), says: 'If you hold the mug a bit to the left, the cocoa goes in. If Stan’s over there, it’s a bit to the right.' },
    { when: all(after('handrail-joints'), not(haveBeenUp)), says: 'Stan’s been holding on to that handrail. I’ve told everybody that Stan’s only keeping it company.' },
    { when: all(haveBeenUp, before('stilt-braces')), says: 'You can see our washing from up there. I waved to it. Then I remembered that we were both up there.' },
    { when: isFinished, says: 'We can both stand on the same side now. We tried it. We didn’t know what to say to each other.' },
    { when: isFinished, says: 'I dropped a pea this morning. I knew exactly where it was. I’ve never known that before.' },
  ],
}

/** What people at home say about the place, once you have been. One line each. */
export const atHome: Partial<Record<Who, Idle[]>> = {
  Bex: [{ when: seen('arriving-great-wobbling'), says: 'You’ve been to Great Wobbling? You’re standing funny. Give it an hour. It took me a week.' }],
  Arthur: [{ when: seen('arriving-great-wobbling'), says: 'Passengers for Great Wobbling are asked to use both sides of the train. It isn’t a joke. I’ve got a form.' }],
  Pat: [{ when: seen('arriving-great-wobbling'), says: 'I sent a parcel to Great Wobbling with “this way up” on it. They sent it back, and asked which way I meant.' }],
}
