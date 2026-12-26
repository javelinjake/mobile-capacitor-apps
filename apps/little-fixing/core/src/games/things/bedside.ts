import type { Thing } from './types'

/** From beside people’s beds, and from their desks: two lights and a clock. */

export const deskLamp: Thing = {
  id: 'desk-lamp',
  name: 'the desk lamp',
  note: 'It’s stopped looking at the desk.',
  trick: 'a clip you can only get to with a panel half off',
  design: 'little-lamp',
  makes: 'a little lamp',
  pieces: [
    { id: 'bulb', kind: 'screw', name: 'the bulb', at: [64, 14, 22, 20], says: ['The bulb. There’s nothing the matter with it. It’s only had nowhere to look.'] },
    { id: 'shade', kind: 'bit', name: 'the shade', at: [54, 4, 42, 40], says: ['The shade lifts off. There’s a moth asleep in it. You put them both down very quietly.'] },
    { id: 'screw', kind: 'screw', name: 'the screw', at: [18, 46, 12, 12], says: ['One screw. Only one. That’s either good news or a trap.'] },
    {
      id: 'plate',
      kind: 'panel',
      name: 'the base plate',
      at: [12, 30, 44, 44],
      slides: [-14, 0],
      needs: [[], ['clip']],
      stuck: 'It’s come half way, and it’s caught on something at the back.',
      says: ['It slides half way and stops. There’s a clip at the back.', 'And off comes the rest. That wasn’t a trap. It was only a clip.'],
    },
    { id: 'clip', kind: 'clip', name: 'the clip', at: [42, 46, 13, 13], says: ['Pop. It’s been waiting to do that since 1994.'] },
    { id: 'weight', kind: 'bit', name: 'the weight', at: [16, 37, 24, 30], says: ['A lump of iron, to stop it falling over. It’s the heaviest thing in the road.'] },
    { id: 'flex', kind: 'wire', name: 'the flex', at: [34, 20, 34, 22], says: ['The flex. It’s tied in a knot, so that nothing could go wrong.'] },
  ],
  failed: { name: 'the neck', at: [38, 30, 32, 18], how: 'snapped', why: 'Somebody wanted it a bit lower. Then a bit lower than that.' },
}

export const alarmClock: Thing = {
  id: 'alarm-clock',
  name: 'the alarm clock',
  note: 'It goes off. Nobody gets up.',
  trick: 'a spring that has to come last',
  design: 'egg-timer',
  makes: 'an egg timer',
  pieces: [
    { id: 'bell-left', kind: 'bit', name: 'the left bell', at: [8, 2, 28, 22], says: ['The left bell. You put it down very carefully. It goes ding anyway.'] },
    { id: 'bell-right', kind: 'bit', name: 'the right bell', at: [64, 2, 28, 22], says: ['The right bell. It’s got a sock in it. That’s one mystery solved.'] },
    { id: 'glass', kind: 'panel', name: 'the glass', at: [20, 12, 60, 60], says: ['The glass pops out, with somebody’s thumb print on it from one very bad morning.'] },
    { id: 'hands', kind: 'bit', name: 'the hands', at: [36, 26, 28, 30], says: ['The hands. It’s been ten to six since the spring. That’s nobody’s favourite time.'] },
    { id: 'face', kind: 'panel', name: 'the face', at: [24, 16, 52, 52], says: ['The face comes away. Behind it, everything’s busier than you’d think from the front.'] },
    { id: 'cog-big', kind: 'gear', name: 'the big gear', at: [28, 36, 30, 30], says: ['The big gear. It goes round once an hour, and thinks it’s in charge.'] },
    { id: 'cog-small', kind: 'gear', name: 'the small gear', at: [52, 26, 22, 22], says: ['The small gear. It does all of the work.'] },
    { id: 'spring', kind: 'spring', name: 'the spring', at: [34, 22, 34, 38], says: ['Boing. That’s why you leave the spring until last.'] },
  ],
  failed: { name: 'the hammer', at: [40, 24, 22, 30], how: 'snapped', why: 'Somebody hit it. Then it hit the bell. It went on like that until one of them gave way.' },
}

export const readingLight: Thing = {
  id: 'reading-light',
  name: 'the reading light',
  note: 'It smells of warm.',
  trick: 'a screw that turns the other way',
  design: 'glasses-stand',
  makes: 'a stand for your glasses',
  pieces: [
    { id: 'screw', kind: 'screw', name: 'the screw', at: [72, 12, 12, 12], says: ['That’s tighter. It goes the other way.', 'There. Whoever made this was left-handed, and never thought to mention it.'] },
    { id: 'door', kind: 'panel', name: 'the battery door', at: [8, 44, 46, 28], says: ['The battery door. It’s been held on with a plaster. It had a bad day once.'] },
    { id: 'battery-top', kind: 'bit', name: 'the top battery', at: [12, 47, 36, 11], says: ['A battery. It’s in backwards.'] },
    { id: 'battery-bottom', kind: 'bit', name: 'the bottom battery', at: [12, 59, 36, 11], says: ['Another battery. It’s in backwards too, so they’d cancelled each other out.'] },
    { id: 'hood', kind: 'panel', name: 'the hood', at: [48, 6, 46, 44], says: ['The hood. There’s a bookmark under it, for a book called Early Nights.'] },
    { id: 'glass', kind: 'bit', name: 'the lens', at: [54, 10, 34, 34], says: ['The lens. Everything looks more important through it.'] },
    { id: 'wire', kind: 'wire', name: 'the wire', at: [26, 30, 38, 20], says: ['One red wire, and one that used to be red.'] },
  ],
  failed: { name: 'the ring round the bulb', at: [52, 14, 32, 26], how: 'melted', why: 'It was a very good book. The light was on until four in the morning.' },
}
