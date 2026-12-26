import type { Line } from '../types'
import { voice } from '../say'

const [sunita, len, lall, wren, pat, bex, marta, dev] = [voice('Sunita'), voice('Len'), voice('Mrs Lall'), voice('Wren'), voice('Pat'), voice('Bex'), voice('Marta'), voice('Dev')]

/** What somebody at the table says as each one goes home: the first you have read right, the second, and so on. The eighth is the end of the morning, and has words of its own. */
export interface Remarks {
  right: readonly Line[]
  taped: readonly Line[]
}

/** One lot for this year, and one for the next. */
export const mendingRemarks: readonly [Remarks, Remarks] = [
  {
    right: [
      len('That’s one. I’ll keep hold of the tape, all the same.'),
      sunita('Two, love. He’s put the tape down. He’s still looking at it.'),
      wren('Three! Is three a lot? It feels like a lot!'),
      pat('Four. They’ll know about that at the harbour by ten.'),
      bex('Five, love. I’ve stopped pretending I’m not watching.'),
      lall('Six. I have put down my cake. I do not do that.'),
      len('Seven. I can’t look. Tell me when you’ve done it.'),
    ],
    taped: [
      len('Don’t mind me. I like a bit of taping.'),
      sunita('He’s humming, love. He only hums when there’s tape.'),
      wren('Can he do my shoe? It isn’t broken. I only want it done.'),
      pat('That’s the first roll gone. He’s a spare one in his hat.'),
      lall('There is tape on my sleeve. I was only walking past.'),
      bex('He’s done the teapot, love. Nobody asked him to.'),
      dev('I shut my eyes for a minute. I’m attached to Marta.'),
    ],
  },
  {
    right: [
      sunita('There’s one, love. That’s how it starts.'),
      len('Two. I’ve let Wren hold the tape. That’s how sure I am.'),
      marta('Three. I’ve not been this calm since about February.'),
      bex('Four, love. That’s half. I’ve cut the cake in half as well.'),
      pat('Five. I’ve run out of people to tell. I’ll go round again.'),
      dev('Six. I’m wide awake. I don’t know what to do about it.'),
      wren('SEVEN! I’m going to be sick, but in a good way!'),
    ],
    taped: [
      len('There’s always one. I brought a new roll, on purpose.'),
      marta('I like it taped. You can see which bit to worry about.'),
      lall('It is very shiny now. One might wear it to something.'),
      sunita('He did that one with his eyes shut, love. He’s showing off.'),
      wren('It’s more tape than thing! That’s the BEST one!'),
      pat('I’ll need a bigger bag to carry that. It’s grown.'),
      bex('I’ve lost him, love. I can hear the tape. I can’t see him.'),
    ],
  },
]
