import type { FinaleLine } from '../types'
import { tell, voice } from '../../say'

const hilda = voice('Hilda')
const cyril = voice('Cyril')
const bea = voice('Bea')

/** The hour, with the pads in: what is said, and which picture it is said over. The pictures are the app’s, by these names. */
export const finale: FinaleLine[] = [
  { shot: 'lane', ...tell('Everybody’s in the lane, looking up. Nobody says anything.') },
  { shot: 'train', ...tell('Here it comes. The big one, right over the top of the village. Fourteen carriages.') },
  { shot: 'cup', ...tell('Hilda is holding a cup and saucer. The tea in it is as flat as a table.') },
  { shot: 'cup', ...hilda('It isn’t. Nothing is. Listen. Nothing’s going.') },
  { shot: 'train', ...tell('The last carriage goes over with a sort of sigh. And then it’s quiet.') },
  { shot: 'clock', ...tell('It’s so quiet you can hear a rope begin to move.') },
  { shot: 'bell', ...tell('BONG.') },
  { shot: 'cyril', ...cyril('Oh.') },
  { shot: 'bell', ...tell('It’s a big, round, golden sort of noise. It goes out over the lane, and it goes on.') },
  { shot: 'cyril', ...cyril('That’s mine. That’s my clock.') },
  { shot: 'cyril', ...cyril('It’s got such a lovely voice.') },
  { shot: 'lane', ...tell('He stands there until the last one has gone. Then he stands there a bit longer.') },
  { shot: 'lane', ...bea('Can we do it again?') },
  { shot: 'lane', ...cyril('In an hour. And the hour after that.') },
  { shot: 'horse', ...bea('This is for you. It’s a horse. He rocks, because I thought you’d miss it.') },
  { shot: 'horse', ...tell('It’s a drawing of a rocking horse, with all the sizes on. You could print that.') },
  { shot: 'lane', ...hilda('And you’re to have a table in the lane. Wednesdays. I’ve told everybody. I only had to whisper.') },
]
