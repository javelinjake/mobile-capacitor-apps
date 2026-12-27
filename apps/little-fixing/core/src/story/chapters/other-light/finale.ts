import type { FinaleLine } from '../../villages/types'
import { tell, voice } from '../../say'

const bex = voice('Bex')
const merrin = voice('Merrin')

/** A Saturday morning on the quay: what is said, and which picture it is said over. The pictures are the app’s, by these names. */
export const finale: FinaleLine[] = [
  { shot: 'sea', ...tell('Saturday morning. There’s a small blue boat, a long way out, where there isn’t usually one.') },
  { shot: 'sea', ...tell('It isn’t very fast. Nobody says so.') },
  { shot: 'quay', ...tell('Everybody’s on the quay. They’ve all come down to look at something else.') },
  { shot: 'boat', ...tell('Somebody in a very old jumper ties up to the new ring, and gives it a pull. Then they give it another.') },
  { shot: 'quay', ...merrin('I’m Merrin. From the Skerry light.') },
  { shot: 'quay', ...merrin('I’ve not said that to anybody for a while. I practised in the boat.') },
  { shot: 'half', ...tell('They’re holding something. It’s half a gate handle.') },
  { shot: 'half', ...merrin('I heard you’ve got a printer.') },
  { shot: 'whole', ...tell('You give them the one you made. They look at it for some time.') },
  { shot: 'whole', ...merrin('How did you know?') },
  { shot: 'whole', ...tell('You tell them that it’s the first thing you ever made here.') },
  { shot: 'quay', ...merrin('I saw your light come on. I thought, there’s somebody still over there. So I had a go at mine.') },
  { shot: 'quay', ...bex('We thought you’d all gone.') },
  { shot: 'quay', ...merrin('I thought you had.') },
  { shot: 'quay', ...tell('Nobody says anything for a bit. Then Bex asks if they’ve eaten.') },
  { shot: 'list', ...merrin('We’ve got a few more things.') },
  { shot: 'list', ...tell('It’s a list. It goes over the page.') },
  { shot: 'list', ...merrin('Quite a few.') },
]
