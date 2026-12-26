import type { Line, PartWords } from '../types'
import { tell, voice } from '../say'

const bex = voice('Bex')

/**
 * The rest of your house, which comes apart a little at a time all year. Nobody asks for any of these. Bex lives here as
 * well, so when she is standing beside one she has something to say about it.
 */
export const houseParts: Record<string, PartWords> = {
  'kettle-lid-knob': {
    thing: 'the kettle',
    carry: 'the knob',
    where: 'in the kitchen',
    broken: 'The kettle lid has no knob. There’s a cork in the hole, and the cork would like to leave.',
    asks: [bex('The knob’s come off the kettle. I’ve been lifting the lid with a sock. It’s a clean sock.')],
    waiting: 'Have a look at the kettle lid. Mind the steam. You can borrow the sock.',
    measured: 'One little hole in a lid, with steam coming out of it. That’s a wet place to be a knob.',
    fitted: [bex('It’s got a knob! I’ll put it on to celebrate. That’s what it’s for.')],
    mended: 'The kettle. It sings just before it boils. It only knows the one song.',
    cracked: 'The knob’s cracked. I’ve got the sock out again. Could you do us another?',
  },
  'curtain-rail-end': {
    thing: 'the curtain',
    carry: 'the end',
    where: 'in your room',
    broken: 'The curtain’s on the floor. The rail had an end on it yesterday. Now it’s got a way out.',
    asks: [bex('Was that your curtain? I heard it go. Either that, or you’d fainted very quietly.')],
    waiting: 'It slides straight off the end of the rail. It only wants something on the end to stop it.',
    measured: 'Just how thick the rail is. It’s a dry little job, stopping a curtain.',
    fitted: [bex('That’s up, then. The gulls had started waving at you.')],
    mended: 'It opens all the way. It shuts all the way. You’ve checked, twice.',
    cracked: 'Your curtain’s down again. The gulls are delighted. Could you do it another end?',
  },
  'door-stop': {
    thing: 'the front door',
    carry: 'the stop',
    where: 'at the bottom of the stairs',
    broken: 'There’s a dent in the wall the shape of the door handle. It’s getting quite detailed.',
    asks: [bex('That door bangs every time anybody comes home in a good mood. The wall’s had enough of us.')],
    waiting: 'It wants something on the floor to stop it. My slipper works, but then I need the slipper.',
    measured: 'Just the gap under the door. Something soft in there, and nobody would hear a thing.',
    fitted: [bex('Go on, slam it. Oh, that’s lovely. It’s like shutting a cake.')],
    mended: 'The door stops here now. You can come home as pleased as you like.',
    cracked: 'The door stop’s had it. My slipper’s back on duty. Could you do another? I’ve one warm foot.',
  },
  'window-box-brackets': {
    thing: 'the window box',
    carry: 'the brackets',
    where: 'on the front of the house',
    broken: 'A window box, hanging on by one corner. Everything in it is looking at the ground.',
    asks: [bex('It went in the night, with a sort of sigh. The flowers are being very brave about it.')],
    waiting: 'I’ve propped it up with the spade. So now we’ve no spade. One thing at a time.',
    measured: 'How deep the ledge is, and the box. It’s out there day and night, whatever’s coming down.',
    fitted: [bex('It’s level! I’ve never had anything level. I’m going to go and get a marble.')],
    mended: 'The window box, dead level. There’s a marble on it. It hasn’t moved.',
    cracked: 'The box is back on the spade, and the marble’s in the drain. Could you do another pair?',
  },
  'bath-plug': {
    thing: 'the plughole',
    carry: 'the plug',
    where: 'in the bathroom',
    broken: 'A drip, and then a gurgle. There’s no plug. There’s a flannel, doing its best.',
    asks: [bex('The plug went down the plughole. I know. I didn’t think it could, either.')],
    waiting: 'I’ve been sitting on the plughole. It does work. You can’t reach the soap, that’s all.',
    measured: 'One plughole. It wants something that gives a little, so nothing gets past it.',
    fitted: [tell('It fills. It goes on filling. Nothing gurgles.'), bex('Right. Nobody needs me till Thursday.')],
    mended: 'A bath, full to the top. The duck has gone to sea.',
    cracked: 'The plug’s split. I’m back to sitting on it. Could you do another? I miss the soap.',
  },
  'cat-flap-hinge': {
    thing: 'the cat flap',
    carry: 'the hinge',
    where: 'in the kitchen wall',
    broken: 'A cat flap with no hinge, leaning on its hole. There’s a cat on the other side, reading the situation.',
    asks: [bex('It’s been behind the ironing board since we moved in. We haven’t got a cat. I think we’re about to.')],
    waiting: 'The cat’s sitting out there, looking at it. It’s being very patient. That can’t last.',
    measured: 'A pin, and how wide the flap is. It’ll be in and out all day long, once word gets round.',
    fitted: [
      tell('It swings. A cat comes in, walks past both of you, and goes up the stairs.'),
      bex('Well. That’s that. We’ve got a cat.'),
    ],
    mended: 'It swings both ways. So does the cat.',
    cracked: 'The flap’s off its hinge. The cat’s sitting in the hole and won’t discuss it. Could you do another?',
  },
  'clothes-airer': {
    thing: 'the clothes airer',
    carry: 'the wheels',
    where: 'over the kitchen table',
    broken: 'The airer’s come down at one end, with the washing on it. There’s a sock in the butter.',
    asks: [bex('It used to go up on a rope. Now it comes down on a rope, and that’s all it does.')],
    waiting: 'There’s a little box on the end of it, with the wheels in. I mean, there were wheels in it.',
    measured: 'Two pegs with nothing on them, and a great deal of wet washing. It wants teeth that don’t mind work.',
    fitted: [bex('Up it goes! Look at that. It’s like having a theatre, only it’s all socks.')],
    mended: 'The airer, right up by the ceiling. It all drips on the one spot where nobody stands.',
    cracked: 'It’s lost a tooth. The sock’s in the butter again. The same sock. Could I have another pair?',
  },
  'landing-lamp': {
    thing: 'the landing lamp',
    carry: 'the other half',
    where: 'at the top of the stairs',
    broken: 'A new lamp, with half a shade. It’s started leaning over to the side that’s missing.',
    asks: [bex('I’ve only ever had the left half. I bought it in a sale. It was half price.')],
    waiting: 'It wants the same again, the other way round. I had a go with my eyes shut. It’s on the fridge.',
    measured: 'Half a lampshade, and paper for the rest. It’s dry up here, and nothing ever happens to it but light.',
    fitted: [bex('Both halves! It goes all the way round! I can see which stair I’m on!')],
    mended: 'The landing lamp. It stays on all night, so the stairs know where they are.',
    cracked: 'The new half’s cracked. It’s a lamp with a side parting again. Could you do another?',
  },
}

/**
 * How you first know: a drip, a bang, a curtain on the floor. Said as you wake up, once, on the first morning there is room
 * for it. After that it is only there to be seen and heard, and it goes in the notebook when you look at it.
 */
export const heardAtHome: Record<string, Line[]> = {
  'kettle-lid-knob': [tell('Something’s rattling in the kitchen. It sounds like a lid with a lot on its mind.')],
  'curtain-rail-end': [tell('It’s very bright in here. Your curtain’s on the floor. It was up when you went to sleep.')],
  'door-stop': [tell('Bang. That was the front door. Bang. That was the front door again.')],
  'window-box-brackets': [tell('There was a sort of sigh in the night, and then a thud. It came from out at the front.')],
  'bath-plug': [tell('Drip. There’s a drip in the bathroom. Drip. It’s taking its time.')],
  'cat-flap-hinge': [tell('Something in the kitchen keeps going clack. It sounds like a very small door.')],
  'clothes-airer': [tell('A long creak downstairs, and then the sound of a week’s washing sitting down.')],
  'landing-lamp': [tell('It’s dark on the landing. You find the top stair with your toe. You find the next one with your knee.')],
}
