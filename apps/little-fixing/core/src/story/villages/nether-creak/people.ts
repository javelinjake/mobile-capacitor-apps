import type { VillagePerson, Who } from '../../../rules/types'
import type { Idle } from '../../people'
import { after, all, before, between, inMonths, seen } from '../../when'

const areTalking = seen('the-other-bank')
const isFinished = seen('nether-creak-mended')

/** What the three of them say when they do not need anything mended. The first three are fine from the day you arrive. */
export const people: Record<Extract<VillagePerson, 'Perpetua' | 'Osk' | 'Jory'>, Idle[]> = {
  Perpetua: [
    { when: before('mill-wheel-paddles'), says: 'I said good morning to it for thirty years. It stopped turning. So I stopped saying good morning.' },
    { says: 'There’s flour in everything here. I had a cup of tea once that came out as a bun.' },
    { says: 'It’s a good pond. It does as it’s told, and it’s quiet. You can’t say that for every pond.' },
    { when: before('flag-clips'), says: 'Is that the ferry? Is it? I hadn’t noticed. I never look at that side. It’s ten past, so it’s late.' },
    { when: all(after('sluice-handle'), before('mill-wheel')), says: 'I let the pond down an inch this morning, and up again. Only to show it that I could.' },
    { when: all(after('butter-churn'), before('mill-wheel')), says: 'I’ve made eleven pounds of butter. I’ve got nobody to give it to. That side’s got bread, I hear.' },
    { when: all(after('ferry-winder'), before('flag-clips')), says: 'The ferry came right up to my side. There was nobody on it. I said hello anyway.' },
    { when: all(areTalking, before('mill-wheel')), says: 'Osk came for tea. Two cups. I’d forgotten the other one had a blue stripe.' },
    { when: all(areTalking, before('mill-wheel')), says: 'It was open. The gate. I’ve gone over it and over it. I’m nearly sure I’d left it open.' },
    { when: isFinished, says: 'I say good morning to it, and it says splosh. That’s all I was ever after.' },
    { when: isFinished, says: 'I ground a sack today, just for the noise. Does your printer hum? Mine hums. It’s the wheel, going your way.' },
  ],
  Osk: [
    { says: 'Eleven yards that way. Eleven yards back. I did a hundred and ten yards yesterday. I slept like a boat.' },
    { says: 'I’m counting the frogs. Don’t tell me how many there are. I’d like to get there on my own.' },
    { says: 'There’s a bridge. We don’t talk about the bridge.' },
    { when: before('flag-clips'), says: 'I don’t land over there. I put the plank out. It’s a very good plank. I’ve had it since 1998.' },
    { when: all(after('ferry-bell-bracket'), before('mill-wheel')), says: 'Somebody rang the bell at six this morning. It was me. I wanted to see if I’d come.' },
    { when: all(after('oar-collar'), before('ferry-winder')), says: 'It goes in a straight line now. I miss the middle a bit. There was a frog I used to nod to.' },
    { when: all(after('ferry-winder'), before('flag-clips')), says: 'It doesn’t need me on it. I’m very pleased. I’ve said so to several people.' },
    { when: all(areTalking, before('mill-wheel')), says: 'She’s got a chair by the window over there. You can see my whole landing stage from it. She never said.' },
    { when: all(areTalking, before('mill-wheel')), says: 'I shut that gate. I’ve thought about it a good deal. I think I may only have shut it on the way back.' },
    { when: all(isFinished, inMonths('March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November')), says: 'Twelve. It’s twelve. They sit in a row now, and watch it go round. I can count them in one go.' },
    { when: isFinished, says: 'I row it across myself, some evenings. It says it can manage. I say I know.' },
  ],
  Jory: [
    { says: 'I always know what people are going to say. It saves them the, er. Bother. Potatoes. The bother.' },
    { says: 'Osk has that half of the house, and I’ve got this half. There’s a line. The wool doesn’t, er. Read.' },
    { says: 'You’re the one with the printer! I’ve heard all about it. It makes things out of, er. Tuesdays.' },
    { when: all(after('bobbin-ends'), before('mill-wheel')), says: 'I’ve wound every bit of wool I own. Then I ran out, so I wound a bit of Osk’s jumper. Osk was, er. In it.' },
    { when: all(after('shutter-dog'), before('mill-wheel')), says: 'It’s so light in here now. It turns out I’ve been weaving everything in, er. Brown.' },
    { when: before('flag-clips'), says: 'Perpetua says to tell Osk she isn’t speaking to them. So I do. Then Osk says to tell her, er. Hello.' },
    { when: all(areTalking, before('mill-wheel')), says: 'They talk all the time now. I can’t get a word in. I’ve never been so, er. No, that’s it. Happy.' },
    { when: all(after('loom'), before('mill-wheel')), says: 'I’ve made the goose a scarf. It’s very long. It’s because of the, er. Goose.' },
    { when: isFinished, says: 'I went on the roundabout. I got off, and it hadn’t. I’m still a little bit, er. North.' },
    { when: all(isFinished, between(7, 21)), says: 'The loom goes all by itself. I sit and watch it, and finish its rows. It lets me get them wrong.' },
  ],
}

/** What people at home say about the place, once you have been. One line each. */
export const atHome: Partial<Record<Who, Idle[]>> = {
  Bex: [{ when: seen('arriving-nether-creak'), says: 'Nether Creak? I went over on that ferry once. I’d packed sandwiches. I’d not got the lid off.' }],
  Arthur: [{ when: seen('arriving-nether-creak'), says: 'Passengers for Nether Creak may have to change on to a ferry. It’s eleven yards. There’s no buffet.' }],
  Pat: [{ when: seen('arriving-nether-creak'), says: 'I had to write “both sides” on Nether Creak’s Christmas card. It was one card. Osk rowed it back and forth.' }],
}
