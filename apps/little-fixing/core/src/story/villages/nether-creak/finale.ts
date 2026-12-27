import type { FinaleLine } from '../types'
import { tell, voice } from '../../say'

const perpetua = voice('Perpetua')
const osk = voice('Osk')
const jory = voice('Jory')

/** The wheel, with everything in: what is said, and which picture it is said over. The pictures are the app’s, by these names. */
export const finale: FinaleLine[] = [
  { shot: 'sluice', ...tell('The sluice goes up. The pond leans forward to have a look.') },
  { shot: 'wheel', ...tell('The water goes over the wheel. The wheel gets wet. That’s all it does.') },
  { shot: 'wheel', ...perpetua('Please.') },
  { shot: 'turning', ...tell('And it turns. Very slowly, like somebody getting up out of a good chair.') },
  { shot: 'stones', ...tell('Inside the mill, the big gear goes round. So the stones go round. There’s flour.') },
  { shot: 'churn', ...tell('The churn starts up in the corner. Nobody’s touching it.') },
  { shot: 'loom', ...tell('Across the water the loom goes clack, and then clack again, and then it doesn’t stop.') },
  { shot: 'gramophone', ...tell('The gramophone gets going. It’s been half way through a waltz since the day it stopped.') },
  { shot: 'ferry', ...tell('The ferry sets off by itself. The wooden duck on its post gets up to full speed.') },
  { shot: 'roundabout', ...jory('The roundabout! Look! It’s going round and round and, er.') },
  { shot: 'roundabout', ...tell('For once, that was the end of the sentence.') },
  { shot: 'village', ...tell('Everything in Nether Creak that ever went round is going round. It’s all in time.') },
  { shot: 'village', ...perpetua('Good morning. Hello. I’m sorry about the letters.') },
  { shot: 'frogs', ...osk('Ten. Eleven. Twelve. They’ve all come out to look. It’s twelve! Somebody write it down!') },
  { shot: 'frog', ...osk('I drew you one, from life. He held very still. He’s got a dial on, so you can count as well.') },
  { shot: 'frog', ...tell('It’s a drawing of a counting frog, with all the sizes on. You could print that.') },
  { shot: 'wire', ...perpetua('And there’s more turning here than we’ve a use for. So I’ve put a wire up, over the hill to yours.') },
  { shot: 'wire', ...perpetua('It’ll run one of your printers twice as quick. You choose which. Say good morning to it from me.') },
]
