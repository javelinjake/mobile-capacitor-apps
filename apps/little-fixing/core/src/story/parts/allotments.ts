import type { PartWords } from '../types'
import { voice } from '../say'

const fitz = voice('Fitz')
const joyce = voice('Joyce')
const pat = voice('Pat')
const wren = voice('Wren')

/** The allotments. */
export const allotmentParts: Record<string, PartWords> = {
  'hose-joint': {
    thing: 'the hose',
    carry: 'the joint',
    where: 'on Fitz’s plot',
    broken: 'A hose in two halves. One of them is watering a path.',
    asks: [fitz('The hose has burst at the joint. My marrow is thirsty, and she is not a patient vegetable.')],
    waiting: 'The hose, please. Look at the hose. The marrow is resting and does not wish to be looked at.',
    measured: 'A hose at one end and a thread at the other. It’s always wet, and the water means it.',
    fitted: [fitz('Water, my darling. Drink. Not you.')],
    mended: 'One hose. The path has gone back to being a path.',
    cracked: 'The joint has gone. She’s had nothing since breakfast. She’s being magnificent. Another?',
  },
  'marrow-cradle': {
    thing: 'the marrow',
    carry: 'the cradle',
    where: 'on Fitz’s plot',
    broken: 'A marrow as long as a bench. Somebody has tucked a blanket round it.',
    asks: [
      fitz('She’s forty kilos.'),
      fitz('If she touches bare wood she bruises, and if she bruises, Pat wins.'),
    ],
    waiting: 'Approach from the left. It’s her good side. And warm your hands.',
    measured: 'Long, deep, and a rail to hang it on. It has to bend round her and not leave a mark.',
    fitted: [fitz('First prize. Look at it. Look at Pat. Oh, now I feel dreadful.')],
    mended: 'She’s lying in it like a cat on a radiator.',
    cracked: 'She’s resting on a cushion. My cushion. I’m standing. Another cradle, if you’d be so kind.',
    watching: ['Pat'],
  },
  'water-butt-tap': {
    thing: 'the water butt',
    carry: 'the tap',
    where: 'on Fitz’s plot',
    broken: 'A water butt. Drip. You find yourself waiting for the next one. Drip.',
    asks: [
      fitz('The water butt drips. I lie awake.'),
      fitz('I can hear it from my house, which is a mile away.'),
    ],
    waiting: 'Listen. There. No, there. Go and look at it, I beg you.',
    measured: 'A thread and a spout. It’s wet from one end of the year to the other. Drip.',
    fitted: [fitz('Silence. Do you hear it? No. Exactly.')],
    mended: 'It doesn’t drip. You wait, just to be sure.',
    cracked: 'It’s back. Drip. I tried humming over it. Now the marrow’s upset. A new tap, please.',
  },
  'hive-spacers': {
    thing: 'the hive',
    carry: 'the spacers',
    where: 'by Joyce’s hedge',
    broken: 'A hive with its frames all leaning on each other. You can hear the bees discussing it.',
    asks: [
      joyce('The bees need nine and a half millimetres between frames.'),
      joyce('Not nine. Not ten. They’re quite firm.'),
    ],
    waiting: 'Go gently. Hum, if you like. Low. They prefer low.',
    measured: 'Nine and a half. Exactly. It’s dry in there, and dark, and very busy.',
    fitted: [joyce('They’ve gone back in. That hum means yes.')],
    mended: 'It hums. You hum back. It feels rude not to.',
    cracked: 'One of the spacers has slipped. It’s nine now. I’ve had complaints. Another set, when you can.',
  },
  'hive-roof-catch': {
    thing: 'the hive roof',
    carry: 'the catch',
    where: 'by Joyce’s hedge',
    broken: 'The hive roof, with a brick on it. There’s a cushion under the brick, so it doesn’t wake anybody.',
    asks: [
      joyce('The wind takes the hive roof off.'),
      joyce('Then I run about apologising to forty thousand bees.'),
    ],
    waiting: 'Lift the brick first. Slowly. Say excuse me.',
    measured: 'A lip and a hook. It’s up there in the sun and the wind all day, which is more than the bees are.',
    fitted: [joyce('That will hold. They send their regards, in their way.')],
    mended: 'The roof stays on. The brick has been kept on as well, for company.',
    cracked: 'The catch gave way. I’ve apologised as far as bee nine hundred. Would you make another?',
  },
  'seed-drill-wheel': {
    thing: 'the seed drill',
    carry: 'the wheel',
    where: 'on Pat’s plot',
    broken: 'A seed drill with one wheel. The carrots have come up in a very neat ring.',
    asks: [pat('My seed drill’s lost a wheel. I’ve been planting carrots in circles.')],
    waiting: 'It’s by the carrots. Start anywhere. You’ll end up back there.',
    measured: 'An axle and a wheel. It grinds through grit in every row, and there are a lot of rows.',
    fitted: [
      pat('Straight rows. Fitz’s rows aren’t straight.'),
      pat('I shan’t say anything. I’ll stand near them.'),
    ],
    mended: 'Straight rows, and one ring in the corner. Pat says that one’s a feature.',
    cracked: 'The wheel’s gone. I’ve planted a spiral. It’s rather good, but I can’t get out. Another?',
  },
  'scarecrow-hand': {
    thing: 'the scarecrow',
    carry: 'the hand',
    where: 'in the cabbages',
    broken: 'A scarecrow with one hand. A crow is holding it.',
    asks: [wren('Our scarecrow lost his hand and now the crows shake the other one.')],
    waiting: 'He’s the one with the crows. You have to say hello to him first. Everyone does.',
    measured: 'One empty sleeve. He’s out in all weathers. He didn’t even come in for the snow.',
    fitted: [wren('He’s waving. He looks like he’s drowning. I love him.')],
    mended: 'He’s waving. A crow waves back.',
    cracked: 'His hand came off. The crows brought it back. They were really nice about it. Can he have another?',
  },
  'station-clock-hand': {
    thing: 'the station clock',
    carry: 'the hand',
    where: 'over the station gates',
    broken: 'The station clock has one hand. It’s right about something, but it won’t say what.',
    asks: [
      joyce('I was eleven years in the station buffet.'),
      joyce('When the clock stopped, I kept its other hand. It’s in my shed.'),
    ],
    waiting: 'It’s only the one hand, up there on its own. It must feel like waving at nobody.',
    measured: 'A long hand, and what it hangs on. It’s high up, in whatever sun and wind there is.',
    fitted: [joyce('Two hands. There. I’ve been waiting to see what time it is.')],
    mended: 'Two hands, and the right time. Somebody on the platform has started to hurry.',
    cracked: 'The long hand has gone. Bees can manage with only the hour. Trains can’t. Another, please.',
  },
}
