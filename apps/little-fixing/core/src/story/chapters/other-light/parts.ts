import type { PartWords } from '../../types'
import { tell, voice } from '../../say'

const arthur = voice('Arthur')
const dev = voice('Dev')
const ida = voice('Ida')
const mags = voice('Mags')
const merrin = voice('Merrin')
const noor = voice('Noor')
const wren = voice('Wren')

/** The Other Light. Four things to talk to somebody with, three for when they come over, and one more. */
export const parts: Record<string, PartWords> = {
  'shutter-slats': {
    thing: 'the shutter',
    carry: 'the slats',
    where: 'up in the lens room',
    broken: 'A shutter for a signal lamp, in a frame. The slats have curled up like old toast.',
    asks: [
      ida('To say something with a light, you have to be able to stop it. Ours only goes round.'),
      ida('So, a shutter. I’ve found the frame. The slats have cooked. A few years by that lamp would do it to anybody.'),
    ],
    waiting: 'The shutter’s up in the lens room. It won’t get any flatter for being left.',
    measured: 'How wide, and how thick. They sit right in front of the lamp, and somebody’s always pulling at them.',
    fitted: [ida('Open. Shut. Open. Good. Now it wants somebody to work it who isn’t me.')],
    mended: 'The shutter. Shut, and the whole room goes dark. Open, and there’s the sea again.',
    cracked: 'Those slats have curled again. It’s a hot spot, that. I’d have another set, when you’re passing.',
  },
  'shutter-handle': {
    thing: 'the shutter handle',
    carry: 'the handle',
    where: 'up in the lens room',
    broken: 'A handle, with two small gears behind it. The handle goes round. Nothing else does.',
    asks: [
      arthur('Attention please. I am told that there is a shutter. A shutter is a signal. I am in charge of signals.'),
      arthur('The handle on that one has lost its teeth. Somebody will have rushed it. One does not rush a signal.'),
    ],
    waiting: 'The handle is at the top of the lighthouse. Passengers for the stairs should take their time.',
    measured: 'The bore, and then the teeth. They will be rubbing all night. It’s hard not to feel for them.',
    fitted: [arthur('One turn, one flash. The light at the window is now ready to depart. I enjoyed that very much.')],
    mended: 'One turn of the handle, and the shutter opens and shuts. It goes clack. It’s a very good clack.',
    cracked: 'We apologise for the shutter handle, which has slipped a tooth. Another would be welcome. There is no hurry.',
  },
  'code-wheel': {
    thing: 'the old drawing',
    carry: 'the code wheel',
    where: 'up in the lens room',
    broken: 'A drawing of a wheel, with letters all round it. There’s a ring on it, from a mug of tea.',
    asks: [
      dev('That light. I’ve been writing it down, on nights. It’s the same thing, over and over. I’m on page nine.'),
      dev('It’s all longs and shorts. You read it with a wheel. The wheel’s gone, but there’s a drawing of it.'),
      dev('Somebody’s put their tea down on the middle. I’m not judging. That’s where I’d have put mine.'),
    ],
    waiting: 'The drawing’s up in the lens room. I’ve put a saucer on it. Bit late, I know.',
    measured: 'That’s how wide it is. It only has to sit there indoors and be turned by somebody yawning.',
    fitted: [dev('Look at that. Shorts go one way, longs go the other. Nine pages, and I can finally read my own writing.')],
    mended: 'The code wheel. You turn it one way for a short and the other for a long, and it stops at a letter.',
    cracked: 'The wheel’s gone soft in the middle. I know how it feels. Could you do another?',
  },
  'chart-clips': {
    thing: 'the chart',
    carry: 'the clips',
    where: 'by the red boat',
    broken: 'A sea chart, held down with a mug and a fish. There’s a small red thumbprint, a long way out.',
    asks: [
      mags('I’ve found the Skerry! It’s on the chart! It’s under the thumbprint! It’s MY THUMB! I was SIX! It was JAM!'),
      mags('I want it up where I can see it! But it keeps trying to leave! Do me some clips!'),
    ],
    waiting: 'The chart’s on the quay! Under the mug! Drink the mug first, if you like!',
    measured: 'That’s how thick the board is! It’s like holding a dog that’s seen a bigger dog!',
    fitted: [mags('It’s not going anywhere! There’s us, there’s the half-way buoy, and there’s my thumb! Sorry, everybody!')],
    mended: 'The chart, clipped down flat. Somebody’s drawn a line from here to the thumbprint, in pencil.',
    cracked: 'One of the clips has gone! The chart got as far as the chip shop! Do me another set, would you?',
  },
  'pump-flap': {
    thing: 'Mags’s pump',
    carry: 'the flaps',
    where: 'by the red boat',
    broken: 'A boat pump with a flap gone stiff. It wheezes like an old dog going upstairs.',
    asks: [
      mags('THEIRS BROKE? I know what that is! It’s the pump! It’s always the pump! Look, mine’s going too!'),
      mags('It’ll be the same as mine! Make two! I’ll leave theirs on the half-way buoy, in a biscuit tin!'),
    ],
    waiting: 'The pump’s on the quay! It’s the one that looks fed up!',
    measured: 'Feel that! It was as soft as a slipper once, that flap! Now it just blows bubbles!',
    fitted: [mags('That’s the one! The other’s going out with the tide! I’ve eaten the biscuits! It’s the least I could do!')],
    mended: 'Mags’s pump, breathing easily. The other flap’s gone out to the half-way buoy, in a biscuit tin.',
    cracked: 'My flap’s split! I’m all bubbles! Theirs is fine, they sent the tin back! Would you do me another?',
  },
  'fog-horn-reed': {
    thing: 'the fog horn',
    carry: 'the reed',
    where: 'on the sea wall',
    broken: 'A fog horn, taller than Wren. If you blow it, you get a smell of seaweed, and no noise at all.',
    asks: [
      wren('I found a HORN! It’s bigger than me! It’s for when it’s foggy and they can’t see us!'),
      wren('I blew it, and nothing came out. Ida says it needs a new reed. I went purple. Marta took a picture.'),
    ],
    waiting: 'It’s on the sea wall, where you go to the lighthouse! You can’t miss it! It’s HUGE!',
    measured: 'It’s like the bit in a whistle, but for a giant. It has to live out there ALL the time, even when it snows.',
    fitted: [
      wren('Everybody cover your ears. I’m going to do it. I’m doing it.'),
      tell('It’s the lowest note you’ve ever heard. It goes out over the water. After a while, a small one comes back.'),
    ],
    mended: 'The fog horn. The sign says “FOG ONLY”. Under that, in felt tip, it says “and birthdays”.',
    cracked: 'The reed’s gone floppy. It goes PFFF. I like PFFF, but Noor says it isn’t safe.',
  },
  'mooring-ring': {
    thing: 'the mooring',
    carry: 'the mooring ring',
    where: 'on the jetty',
    broken: 'A big iron bolt, with nothing on it. Noor’s put a cone beside it. It’s a small cone.',
    asks: [
      noor('Somebody’s coming over. There’s a form for that. It’s older than I am, so I’ve written a new one.'),
      noor('There’s nowhere to tie up. The ring rusted through before my time. I’d like it done before they need it.'),
    ],
    waiting: 'It’s on the jetty. I’ve put a cone beside it, so that nobody trips over nothing.',
    measured: 'A boat goes up and down with the tide, all day long. So that’s which way it’ll be pulled.',
    fitted: [noor('I’ve leaned on it with my whole weight. I’ve written “Strong”. I don’t often write just the one word.')],
    mended: 'A mooring ring, with room for one small boat. Noor’s painted VISITORS beside it, very straight.',
    cracked: 'The ring has begun to give. I’ve put the cone back. Could I trouble you for another?',
  },
  'skerry-handle': {
    thing: 'the small blue boat',
    carry: 'the gate handle',
    where: 'at the end of the jetty',
    broken: 'A small blue boat, a long way from home. It’s called “Also”.',
    asks: [merrin('Don’t mind me. I’m to see somebody about a gate.')],
    waiting: 'I’m to see somebody about a gate. I can wait. I’m good at it.',
    measured: 'A small blue boat, a long way from home. You know what it’s come for. You’ve only got to fetch it.',
    fitted: [merrin('That’s the one.')],
    mended: 'The boat’s called “Also”. There’s a flask in it, and a list. It’s quite a long list.',
    cracked: 'It’s held up all right. It’s only me that’s started to creak.',
  },
}
