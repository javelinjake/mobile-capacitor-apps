import type { VillagePerson, Who } from '../../../rules/types'
import type { Idle } from '../../people'
import { after, all, any, before, between, seen } from '../../when'

const areThePadsIn = after('viaduct-pads')
const isFinished = seen('much-rattling-mended')

/** What the three of them say when they do not need anything mended. The first three are fine from the day you arrive. */
export const people: Record<Extract<VillagePerson, 'Hilda' | 'Cyril' | 'Bea'>, Idle[]> = {
  Hilda: [
    { when: before('viaduct-pads'), says: 'SIT ANYWHERE! Sorry. There was one going over in my head.' },
    { says: 'It’s tea, or it’s tea with a rock cake. I did sponges once. They all came out leaning.' },
    { says: 'They never stop here, the big ones. I wave, though. One of them’s bound to be hungry.' },
    { when: all(after('cup-rail-caps'), before('viaduct-pads')), says: 'I had eleven cups at breakfast and I’ve got eleven cups now. I counted them twice, for the pleasure.' },
    { when: all(after('teapot-lid-ring'), before('viaduct-pads')), says: 'I’ve been telling the teapot things. It’s a very good listener, now it’s not talking.' },
    { when: all(after('shop-sign-hook'), before('viaduct-pads')), says: 'Three people came in and asked if we were a tea room. Three! I said it’s on the sign.' },
    { when: all(seen('did-it-strike'), before('drumstick-tips')), says: 'He’s wound that clock for forty years. He’s never heard it. He never told me. I’d have shouted.' },
    { when: all(seen('that-was-it'), before('viaduct-pads')), says: 'Dum, dum, dum. I had to go and stand in the larder. It was only dust, in my eye.' },
    { when: all(areThePadsIn, any(before('bell-clapper-collar'), before('lamp-post-collar'))), says: 'I put a spoon down, and it’s still there. I’ve been back to look at it.' },
    { when: isFinished, says: 'I can whisper. Did you hear that? No. That’s how good it was.' },
  ],
  Cyril: [
    { when: before('viaduct-pads'), says: 'It strikes on the hour. So does the train. I’ve never liked to push in.' },
    { says: 'Eighty-eight turns, every morning. I’ve had three goes at counting them. It’s eighty-eight.' },
    { says: 'It’s right twice a day, that clock. And all the times in between as well.' },
    { when: all(after('window-wedges'), before('viaduct-pads')), says: 'I finished the crossword, once it was out of the window. Seven across was “quiet”.' },
    { when: all(after('lamp-post-collar'), before('viaduct-pads')), says: 'I said good evening to that lamp post and it didn’t agree. I walked home quite upright.' },
    { when: all(seen('did-it-strike'), before('drumstick-tips')), says: 'What’s it like, do you think? A bong? I’ve always thought of it as more of a bong.' },
    { when: all(after('ear-trumpet'), before('viaduct-pads')), says: 'I can hear a snail with this. I couldn’t tell you what it was saying. But it was saying it.' },
    { when: all(seen('that-was-it'), before('bell-clapper-collar')), says: 'She drums it for me every hour now. She’s only been late the once, and that was for toast.' },
    { when: all(after('bell-clapper-collar'), before('viaduct-pads')), says: 'It’s all there now. It’s got everything it needs. It only wants a bit of hush.' },
    { when: all(isFinished, between(7, 21)), says: 'I set out to hear every one of them. I’m having a little sit-down between the ones and the twelves.' },
    { when: isFinished, says: 'It is a bong. I had it right. I had it right the whole time.' },
  ],
  Bea: [
    { when: before('viaduct-pads'), says: 'I’m allowed to drum all day. Nobody can tell. It’s the best village in the world.' },
    { says: 'I’m nine. I’ve been nine for ages. I think it got stuck.' },
    { says: 'Do you do anything loud? You should do something loud. It’s nice.' },
    { when: all(after('drum-foot'), before('viaduct-pads')), says: 'I’ve got the potato’s old place now. It’s the best bit of the step. You get all the bumps.' },
    { when: all(seen('did-it-strike'), before('drumstick-tips')), says: 'It’s sad, isn’t it? It’s like if you did a really good drawing, but it was always in the dark.' },
    { when: all(seen('that-was-it'), before('viaduct-pads')), says: 'Twelve o’clock’s the hard one. My arms get tired. He says I can round it down.' },
    { when: all(areThePadsIn, before('bell-clapper-collar')), says: 'They can all hear me now. Hilda said, “Oh! It’s you! I thought it was the pipes.”' },
    { when: isFinished, says: 'He doesn’t need me to do it any more. So I do it at half past. He says that’s much better.' },
  ],
}

/** What people at home say about the place, once you have been. One line each. */
export const atHome: Partial<Record<Who, Idle[]>> = {
  Bex: [{ when: seen('arriving-much-rattling'), says: 'Much Rattling? I went for a cup of tea there once. I got most of it.' }],
  Arthur: [{ when: seen('arriving-much-rattling'), says: 'Passengers for Much Rattling should hold on to their hats. And afterwards, to their tea.' }],
  Pat: [{ when: seen('arriving-much-rattling'), says: 'I send Much Rattling’s post in an egg box. I don’t know what they do with the egg boxes. Eggs, I expect.' }],
}
