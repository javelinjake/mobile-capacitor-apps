import type { Line } from '../types'
import { tell } from '../say'

/** What you see when the last gear goes round the wrong way, by board. It works like that, so you can leave it. */
export const goesBackwards: Record<string, Line> = {
  'belt-roller': tell('The belt runs backwards. The test sandwich comes home.'),
  'dome-wheel': tell('You push the dome one way and it goes the other. The sky’s still all there.'),
  'clothes-airer': tell('You pull, and the airer comes down. You let go, and up it goes. You could get used to it.'),
  'second-tune': tell('It plays from the end to the beginning. It sounds like somebody tidying up.'),
  'sluice-handle': tell('You wind it open and it shuts. The ducks look at the gate, and then at you.'),
  'butter-churn': tell('It churns the other way round. Butter has never minded.'),
  'ferry-winder': tell('You wind the ferry in, and it goes out. It’s only eleven yards.'),
  'loom': tell('It weaves from the end to the start. Some people read books like that.'),
  'mill-wheel': tell('The wheel goes round backwards. It looks as if it’s putting the water back.'),
  'ski-lift-gate': tell('Step on, and the gate shuts. Step off, and it opens. It’s nearly manners.'),
  'cable-car': tell('The one at the top comes down, and the one at the bottom goes up. You wait for the difference.'),
  'shutter-handle': tell('Open is shut and shut is open. It’s a short dark and a long light, so it still says something.'),
  'lens-gear': tell('The light would go round the other way. No boat would ever know. Ida would.'),
}
