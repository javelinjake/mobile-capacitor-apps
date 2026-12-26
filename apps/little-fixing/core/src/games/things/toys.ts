import type { Thing } from './types'

/** From the bottom of people’s toy boxes, and one from a bath. */

export const mouse: Thing = {
  id: 'wind-up-mouse',
  name: 'the wind-up mouse',
  note: 'The key goes round. That’s all that does.',
  trick: 'an eye that is a screw',
  design: 'walking-mouse',
  makes: 'a mouse that walks',
  pieces: [
    { id: 'key', kind: 'screw', name: 'the key', at: [40, 0, 22, 18], says: ['The key comes out. The mouse looks relieved.'] },
    { id: 'eye', kind: 'screw', name: 'the eye', at: [16, 24, 12, 12], says: ['The eye’s a screw. It winks at you the whole way out.'] },
    { id: 'tail', kind: 'wire', name: 'the tail', at: [76, 32, 24, 16], says: ['The tail. It’s a bootlace. You’d never have known.'] },
    { id: 'coat', kind: 'panel', name: 'the coat', at: [8, 10, 74, 58], says: ['The coat comes off in one. Underneath it’s all tin and nerves.'] },
    { id: 'wheels', kind: 'bit', name: 'the wheels', at: [22, 44, 48, 18], says: ['Two wheels. It never ran anywhere. It rolled, and let people think so.'] },
    { id: 'spring', kind: 'spring', name: 'the spring', at: [30, 18, 34, 32], says: ['Boing. The spring goes twice round the mat and lies down.'] },
  ],
  failed: { name: 'the winding peg', at: [36, 26, 28, 20], how: 'worn', why: 'It was square once, for the key to hold on to. Forty years of being wound up will do that.' },
}

export const train: Thing = {
  id: 'toy-train',
  name: 'the toy train',
  note: 'It keeps leaving without the others.',
  trick: 'a nut that wants the spanner you find on the way',
  design: 'tiny-tram',
  makes: 'a tiny tram',
  pieces: [
    { id: 'driver', kind: 'clip', name: 'the driver', at: [58, 14, 16, 18], says: ['The driver’s been put in backwards. That explains a lot of the timetable.'] },
    { id: 'coal', kind: 'bit', name: 'the coal', at: [76, 20, 22, 32], says: ['The coal’s all one piece. There’s a tiny spanner hidden under it.'] },
    { id: 'spanner', kind: 'bit', name: 'the tiny spanner', at: [78, 24, 18, 22], says: ['A tiny spanner. Somebody lost this in 1987, and looked everywhere but here.'] },
    { id: 'nut', kind: 'screw', name: 'the nut', at: [24, 30, 12, 12], needs: [['spanner']], stuck: 'It’s a nut, and it’s too tight for fingers. It wants a very small spanner.', says: ['The tiny spanner fits the tiny nut. That’s the best thing that’ll happen all day.'] },
    { id: 'engine', kind: 'panel', name: 'the engine', at: [4, 14, 52, 50], says: ['The engine lifts off. There isn’t one inside. It was you pushing it, all that time.'] },
    { id: 'floor', kind: 'panel', name: 'the floor of the cab', at: [56, 18, 20, 42], says: ['The floor. There’s a very small sandwich on it.'] },
    { id: 'axle', kind: 'bit', name: 'the wheels', at: [12, 22, 32, 36], says: ['The wheels come away together. They still know which way the shop is.'] },
  ],
  failed: { name: 'the hook at the back', at: [40, 30, 34, 18], how: 'missing', why: 'The end of it came off under a sofa. The carriages have been under there ever since.' },
}

export const bathToy: Thing = {
  id: 'bath-toy',
  name: 'the bath toy',
  note: 'It only goes round and round.',
  trick: 'water that has to be let out first',
  design: 'toy-boat',
  makes: 'a toy boat',
  pieces: [
    { id: 'plug', kind: 'clip', name: 'the plug', at: [32, 44, 12, 12], says: ['The plug. Stand back.'] },
    { id: 'water', kind: 'water', name: 'the bath water', at: [12, 20, 44, 40], says: ['You mop it up. There’s more bath in this whale than there is in some baths.'] },
    { id: 'sock', kind: 'bit', name: 'the small sock', at: [16, 24, 18, 14], says: ['A very small sock. Somebody has been blaming the washing machine for that.'] },
    { id: 'screw', kind: 'screw', name: 'the screw', at: [38, 30, 12, 12], says: ['The screw’s gone green, but it comes. It’s been swimming for years.'] },
    { id: 'fin', kind: 'clip', name: 'the tail fin', at: [78, 22, 20, 34], says: ['The tail pops off. It waves on the way.'] },
    { id: 'top', kind: 'panel', name: 'the top of the whale', at: [6, 10, 78, 60], says: ['The top comes off. It’s hollow. It’s all been bluff.'] },
    { id: 'band', kind: 'wire', name: 'the rubber band', at: [26, 26, 50, 16], says: ['A rubber band. That’s the engine. You wind up its tail and stand well clear.'] },
  ],
  failed: { name: 'the tail peg', at: [38, 28, 30, 22], how: 'worn', why: 'There’s sand in the bath in August. It went round in it every night, like a very slow file.' },
}
