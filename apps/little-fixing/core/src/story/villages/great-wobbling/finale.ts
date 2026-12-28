import type { FinaleLine } from '../types'
import { tell, voice } from '../../say'

const morwenna = voice('Morwenna')
const stan = voice('Stan')
const dot = voice('Dot')

/** The whole village, stood still: what is said, and which picture it is said over. The pictures are the app’s, by these names. */
export const finale: FinaleLine[] = [
  { shot: 'marble', ...tell('Dot puts a marble down on the deck.') },
  { shot: 'marble', ...tell('Everybody waits to see which way it goes.') },
  { shot: 'still', ...stan('It’s thinking about it.') },
  { shot: 'still', ...tell('It isn’t. It’s a marble, on a flat floor. There’s nowhere that it needs to be.') },
  { shot: 'level', ...tell('On the front of the café, the bubble goes to the middle. It’s never been there. It has a look round.') },
  { shot: 'trolley', ...tell('Your workbench rolls up to the café, and stops. It puts on its own brake.') },
  { shot: 'cafe', ...tell('Indoors, eleven cups stop swinging. You hadn’t noticed the noise until it went.') },
  { shot: 'cafe', ...dot('I’ve leaned on this counter for thirty years. I think I was holding it up.') },
  { shot: 'cafe', ...stan('You can let go now.') },
  { shot: 'cafe', ...dot('So can you.') },
  { shot: 'car', ...morwenna('All aboard, then. It’ll be smooth as anything. I’ll hum anyway. I’ve got used to the tune.') },
  { shot: 'top', ...tell('From the top you can see the whole of Great Wobbling. It isn’t.') },
  { shot: 'top', ...stan('We’ll have to change the sign.') },
  { shot: 'top', ...dot('We’ll do no such thing.') },
  { shot: 'lighthouse', ...tell('And a long way off, past all the hills, there’s the sea, and a very small lighthouse. You know that one.') },
  { shot: 'boat', ...dot('This is as near as we’ve ever been to the sea. So we made something for it, in case we get any nearer.') },
  { shot: 'boat', ...stan('It’s a boat, and it folds up. That way, if the sea’s busy, it still goes in a pocket.') },
  { shot: 'boat', ...tell('It’s a drawing of a fold-up boat, with all the sizes on. You could print that.') },
  { shot: 'post', ...morwenna('This cable goes further than the top, you know. It goes down the other side, as far as your garden.') },
  { shot: 'post', ...morwenna('So order your plastic by five, and I’ll send it over. It’ll be on your step at seven, the same night.') },
]
