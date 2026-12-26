import type { PartWords } from '../types'
import { tell, voice } from '../say'

const bex = voice('Bex')
const sunita = voice('Sunita')
const tomasz = voice('Tomasz')

/** Unit 4, the old works. */
export const worksParts: Record<string, PartWords> = {
  'pattern-drawer-pulls': {
    thing: 'the pattern drawers',
    carry: 'the pulls',
    where: 'at the works',
    broken: 'Twelve wide drawers with no handles. Two screw holes in each, like twelve surprised faces.',
    asks: [
      bex('Twelve drawers and no handles. It’s all patterns in there.'),
      bex('Every single thing in the village.'),
    ],
    waiting: 'I got one open with a fork. There’s a drawing of a hinge in it. It’s a beautiful hinge.',
    measured: 'Two screws, and the gap between. They’re indoors, and dry as paper. They’re mostly paper.',
    fitted: [
      bex('They’re all signed. Every drawing. I.M. That’s my nan.'),
      bex('The gate handle’s in here. Eight millimetres. She drew our gate handle.'),
      bex('I’m fine. It’s dusty in here. You’re dusty.'),
    ],
    mended: 'Every hook and hinge in the village, in pencil. Each one is signed: I.M.',
    cracked: 'Some of the pulls have gone. I’m back on the fork. I’d only got as far as doorstops. More?',
  },
  'skylight-catch': {
    thing: 'the skylight',
    carry: 'the catch',
    where: 'in the works roof',
    broken: 'A skylight, hanging open. A pigeon looks down at you like a landlord.',
    notYet: 'The pigeon’s still settling in. It’ll keep for a day or two.',
    asks: [bex('There’s a hole in the roof the shape of a pigeon. The pigeon’s still using it.')],
    waiting: 'It’s up the ladder. He’ll stare. Stare back. Don’t let him think it’s his.',
    measured: 'A bar and a lip. It’s out on the roof, in the sun and the rain, next to a pigeon.',
    fitted: [bex('Light in here at last. Look how big it is.')],
    mended: 'It shuts. The pigeon knocks now.',
    cracked: 'The catch has gone. He’s back, and he’s brought sticks. Could you do another, before he settles?',
  },
  'canteen-urn-tap': {
    thing: 'the urn',
    carry: 'the tap',
    where: 'in the works canteen',
    broken: 'A tea urn the size of a small pony. It has a dent, and no tap. There’s a mug under it anyway.',
    notYet: 'Nobody’s been here long enough to be thirsty. The mug can wait.',
    asks: [sunita('My mum ran this canteen, love. That’s her urn. I’d know that dent anywhere.')],
    waiting: 'It’s on the counter, love. It isn’t broken. Mum always said it was having a sit down.',
    measured: 'A thread and a barrel. That’s boiling water going through it, until everybody’s had one.',
    fitted: [sunita('Tea at ten and three, same as it was. She’d have said the tap was too clean.')],
    mended: 'Tea at ten and three. In between, it mutters to itself and gets ready.',
    cracked: 'Tap’s gone, love. There’s tea on the floor, and they’re still queuing. One more?',
  },
  'belt-roller': {
    thing: 'the belt',
    carry: 'the roller',
    where: 'at the works',
    broken: 'A long belt with a roller missing. Somebody has put a sandwich on it, to see.',
    notYet: 'There aren’t any parcels for it to carry yet. The sandwich is in no hurry.',
    asks: [
      tomasz('There’s a belt here! For parcels!'),
      tomasz('If it had a roller I could stand still while things came to me!'),
    ],
    waiting: 'Mind the sandwich. That’s my test sandwich. It hasn’t moved. That’s the whole problem.',
    measured: 'The hole through it, and how long. It turns all shift, with boxes on its back.',
    fitted: [tomasz('Look at it go. I’ve been late my whole life and now the parcels are early.')],
    mended: 'Boxes come down it on their own. At one o’clock, so does a sandwich.',
    cracked: 'The roller’s split. I ran after a parcel, and I caught it. I’ve never caught one. Another?',
  },
  // Nobody asks: it is a note under the door to the hill (`the-note`). You leave the knob there, and Ida’s own words for
  // when it goes in are the first thing she says in the dome (`meeting-ida`).
  'telescope-focus-knob': {
    thing: 'the note',
    carry: 'the focus knob',
    where: 'under the door at the back of the works',
    broken: 'A small door at the back, locked. The draught under it smells of soup.',
    notYet: 'It’s locked, and it isn’t saying why. It might have more to say another day.',
    asks: [
      tell('There’s a note under the door. “One focus knob. 8 mm shaft. Leave it at the dome. No need to knock.”'),
      bex('That’s the same writing. That ink’s not even old.'),
    ],
    waiting: 'The shaft is drawn on the back of the note, life size. Somebody doesn’t want any questions.',
    measured: 'A shaft with a flat side. It’s for indoors, and for turning gently, in the cold.',
    fitted: [
      tell('You leave the knob at the door. You don’t knock.'),
      tell('You look round. When you look back the knob has gone, and the door is open.'),
    ],
    mended: 'The small door is open. The path behind it goes up. It goes up for some time.',
    cracked: 'Your knob has split. I can only see half of Saturn. It’s a perfectly good half. Another, please.',
    watching: ['Bex'],
  },
}
