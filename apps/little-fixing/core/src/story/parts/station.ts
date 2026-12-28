import type { PartWords } from '../types'
import { tell, voice } from '../say'

const tomasz = voice('Tomasz')
const arthur = voice('Arthur')
const ines = voice('Ines')
const bex = voice('Bex')

/** The old station. */
export const stationParts: Record<string, PartWords> = {
  'guards-whistle': {
    thing: 'the old whistle',
    carry: 'the whistle',
    where: 'on Tomasz’s trolley',
    broken: 'What’s left of a whistle. It used to have three dimensions.',
    asks: [tomasz('I sat on my whistle. I’m a train guard with no whistle. I’ve been shouting PEEP.')],
    waiting: 'It’s on the trolley. It might still be warm. Back pocket. Sorry.',
    measured: 'Just the slot, where the noise gets out. It gets blown all day, so it’s always a bit wet.',
    fitted: [tomasz('PEEP! Sorry. I meant to use the whistle.')],
    mended: 'It works. Anybody in the village can tell you that it works.',
    cracked: 'I moved it to the other pocket. It turns out I sit on both. Could I have another? PEEP.',
  },
  'signal-lever-cap': {
    thing: 'lever four',
    carry: 'the cap',
    where: 'in the signal box',
    broken: 'A row of levers with shiny caps. Lever four is wearing a sock.',
    asks: [
      arthur('Attention please. The cap has come off lever four.'),
      arthur('This is lever four. This is me, holding it.'),
    ],
    waiting: 'Would the person with the callipers please go to lever four. That is you. Thank you.',
    measured: 'The lever, and the pin through it. It’s pulled by hand, all day, when there are trains.',
    fitted: [arthur('Lever four is now ready for departure. It won’t go anywhere. It’s a lever.')],
    mended: 'Lever four, with its cap on. The sock has been returned to service.',
    cracked: 'We apologise for lever four. The cap has split. The sock is standing in. A new cap, please.',
  },
  'ticket-machine-gear': {
    thing: 'the ticket machine',
    carry: 'the gear',
    where: 'in the ticket hall',
    broken: 'A ticket machine. You press the button. Inside, something tries its best.',
    asks: [
      arthur('We regret that no tickets are available.'),
      arthur('This is due to a gear. The gear is due to age.'),
    ],
    waiting: 'The front comes off if you lift it and sigh. Both are important.',
    measured: 'The middle, the edge, and a lot of very small teeth. They rub on each other all day.',
    fitted: [
      arthur('The first ticket in twenty-two years. It’s yours.'),
      arthur('And so is this. I found it behind the timetable.'),
      tell('Another torn quarter of a drawing. It’s that big round thing with teeth.'),
      tell('In the corner, before it tears, it says NOT TO BE.'),
    ],
    mended: 'You press the button. It prints a ticket, and gives it a little push. It has been looking forward to this.',
    cracked: 'We regret the gear. I’ve been drawing tickets by hand. My trains look like loaves. Another?',
  },
  'bench-end-caps': {
    thing: 'the bench',
    carry: 'the end caps',
    where: 'on the platform',
    broken: 'A bench with two sharp ends, and a notice about them. The notice is sharp as well.',
    notYet: 'Nobody’s sat here in a while. It isn’t sharp at anybody yet.',
    asks: [
      arthur('Passengers are advised that the bench is sharp at both ends.'),
      arthur('There are no passengers, but still.'),
    ],
    waiting: 'The bench is on platform one. There is only platform one. We like to be clear.',
    measured: 'A round tube at each end. It’s out on the platform in all weathers, without a coat.',
    fitted: [arthur('You may now be seated. Oh, somebody is.')],
    mended: 'A bench, safe at both ends. The middle was always fine.',
    cracked: 'A cap has failed. Passengers should sit down from the left. Could we have some new ones?',
  },
  'suitcase-wheel': {
    thing: 'the suitcase',
    carry: 'the wheel',
    where: 'on the platform',
    broken: 'A suitcase with three wheels. It’s come a long way, and not all of it was flat.',
    notYet: 'It’s only just got off the train. It would like a sit down first.',
    asks: [
      ines('Hello. Is there somewhere that mends things?'),
      ines('This used to have four wheels and a sensible owner.'),
    ],
    waiting: 'Do move it about. It’s mostly notebooks, and one good shoe.',
    measured: 'An axle and a wheel. It’s all cobbles here. A hard one would rattle your arm off.',
    fitted: [ines('It doesn’t make a sound. I came for one night, you know. What’s that lighthouse?')],
    mended: 'Four wheels. It still hasn’t gone anywhere.',
    cracked: 'The wheel’s split. I’m not leaving. I’d just like to know that I could. Another, please?',
  },
  'model-train-coupling': {
    thing: 'the 4:15',
    carry: 'the coupling',
    where: 'in the ticket hall',
    broken: 'A model train, in a glass case. The engine has left. The carriages haven’t noticed.',
    notYet: 'They aren’t due anywhere yet. It would be a shame to worry them.',
    asks: [
      arthur('The 4:15 has come apart.'),
      arthur('It’s a model. Please don’t let that make you feel differently about it.'),
    ],
    waiting: 'Please lift the glass with both hands. The passengers are very small, and they trust me.',
    measured: 'A tiny hook and a tiny bar. Nobody ever touches it. It lives behind glass, like royalty.',
    fitted: [arthur('Coupled. The 4:15 is running on time. One of us should.')],
    mended: 'The 4:15, all in one piece. If you crouch, there’s a tiny man reading a tiny paper.',
    cracked: 'The 4:15 has parted. The dining car is alone with its thoughts. A new coupling, please.',
  },
  'works-door-crank': {
    thing: 'the big door',
    carry: 'the crank',
    where: 'by the siding',
    broken: 'A big iron door with a snapped crank. Ivy has grown over the words at the top.',
    notYet: 'It’s stayed shut this long, and the ivy isn’t ready to let go of it.',
    asks: [
      tomasz('That big door by the siding? Handle’s snapped off.'),
      tomasz('Twenty years I’ve gone past it. What’s in there?'),
    ],
    waiting: 'Go and put your ear on it. I did. You get a cold ear. But still. What’s in there?',
    measured: 'A square, an arm and a grip. You’d have to put your whole weight on it, and then some.',
    fitted: [
      tomasz('It’s moving. It’s actually moving. Er. Bex? Are you all right?'),
      tell('The ivy has come away. Over the door, in iron letters: MARLOW FIXINGS.'),
      bex('That’s my name. On the wall. That’s my actual name.'),
      bex('Mum said Nan worked in an office.'),
    ],
    mended: 'MARLOW FIXINGS, in iron. The ivy has kept the rain off it all this time.',
    cracked: 'The crank’s split. It still opens if three of us believe in it. Could we have another?',
    watching: ['Bex'],
  },
}
