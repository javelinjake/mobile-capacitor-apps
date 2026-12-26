import type { Thing } from './types'

/** Things that made a noise, until they did not: a cassette player, a box of jokes, and a radio. */

export const cassettePlayer: Thing = {
  id: 'cassette-player',
  name: 'the cassette player',
  note: 'It plays everything but the middle.',
  trick: 'a door that wants a button pressing',
  design: 'dancing-bird',
  makes: 'a bird that dances',
  pieces: [
    { id: 'eject', kind: 'clip', name: 'the eject button', at: [70, 60, 18, 14], says: ['You press Eject. The door opens. Then Eject ejects itself.'] },
    { id: 'door', kind: 'panel', name: 'the door', at: [18, 8, 64, 38], needs: [['eject']], stuck: 'It’s shut tight. There must be something to press.', says: ['The door comes off in your hand. It was only ever holding on to be polite.'] },
    { id: 'tape', kind: 'bit', name: 'the tape', at: [24, 13, 52, 29], says: ['A tape: Songs for Driving. Side A’s worn right through. Side B’s as good as new.'] },
    { id: 'screw-left', kind: 'screw', name: 'the left screw', at: [30, 20, 12, 12], says: ['A screw, where the tape was. It’s heard every one of those songs.'] },
    { id: 'screw-right', kind: 'screw', name: 'the right screw', at: [58, 20, 12, 12], says: ['The other screw. It comes out humming.'] },
    { id: 'deck', kind: 'panel', name: 'the deck', at: [12, 6, 76, 50], says: ['The deck slides off, and there’s the works.'] },
    { id: 'belt', kind: 'wire', name: 'the belt', at: [18, 20, 44, 26], says: ['The belt. It’s a rubber band with a job.'] },
  ],
  failed: { name: 'the play wheel', at: [38, 22, 28, 28], how: 'missing', why: 'One tooth, gone. So it slips once every time round, and always in the best bit.' },
}

export const jokeBox: Thing = {
  id: 'joke-box',
  name: 'the joke box',
  note: 'It always stops before the end.',
  trick: 'a box in a box in a box',
  design: 'rubber-chicken',
  makes: 'a rubber chicken',
  pieces: [
    { id: 'catch', kind: 'clip', name: 'the catch', at: [42, 64, 16, 13], says: ['The catch goes click. “Is this thing on?” says the box.'] },
    { id: 'handle', kind: 'screw', name: 'the handle', at: [82, 28, 18, 20], says: ['The handle unwinds. “Knock knock,” says the box.'] },
    { id: 'lid-big', kind: 'panel', name: 'the big lid', at: [6, 6, 84, 64], says: ['There’s a box in the box. “Who’s there?” it says. It does both voices.'] },
    { id: 'lid-middle', kind: 'panel', name: 'the middle lid', at: [18, 14, 60, 48], says: ['And a box in that. “Cargo,” it says. You can hear it trying not to laugh.'] },
    { id: 'lid-small', kind: 'panel', name: 'the small lid', at: [27, 21, 42, 34], says: ['And the last one. “Cargo who?” it says. And it stops. It always stops there.'] },
    { id: 'snake', kind: 'spring', name: 'the paper snake', at: [30, 24, 36, 28], says: ['A paper snake jumps out. It’s quite old. It has a sit down.'] },
  ],
  failed: { name: 'the drum with the jokes on', at: [32, 28, 32, 22], how: 'missing', why: 'You turn it with a finger in the gap. “Car go beep,” says the box. It’s so pleased.' },
}

export const beeRadio: Thing = {
  id: 'bee-radio',
  name: 'the radio shaped like a bee',
  note: 'It hums. That isn’t the radio.',
  trick: 'a real bee, who moves when asked',
  design: 'bee',
  makes: 'a bee',
  pieces: [
    { id: 'bee', kind: 'bee', name: 'the bee', at: [15, 30, 16, 13], slides: [50, 0], says: ['It’s a real one, asleep. It gets up, walks over to the other screw, and sits on that.', 'You open the window. Off it goes, to tell somebody about you.'] },
    { id: 'screw-left', kind: 'screw', name: 'the left screw', at: [17, 31, 12, 12], says: ['The screw’s still warm, from being sat on.'] },
    { id: 'screw-right', kind: 'screw', name: 'the right screw', at: [67, 31, 12, 12], says: ['The other screw. There’s a very small footprint on it.'] },
    { id: 'wing-top', kind: 'clip', name: 'the top wing', at: [30, 0, 32, 26], says: ['One wing. It’s how you turned it up.'] },
    { id: 'wing-bottom', kind: 'clip', name: 'the bottom wing', at: [30, 54, 32, 26], says: ['The other wing. It’s how you turned it down.'] },
    { id: 'back', kind: 'panel', name: 'the stripy back', at: [8, 12, 84, 56], says: ['The stripy back comes off. Inside there’s honey on nearly everything.'] },
    { id: 'dial', kind: 'gear', name: 'the dial', at: [16, 26, 26, 26], says: ['The dial. It’s been stuck on the gardening programme. Nobody inside had complained.'] },
    { id: 'speaker', kind: 'bit', name: 'the speaker', at: [50, 22, 34, 34], says: ['The speaker. If you hold it to your ear, you can hear the sea. It might be the sea.'] },
  ],
  failed: { name: 'the foot of the aerial', at: [36, 28, 28, 22], how: 'snapped', why: 'Somebody leaned out of a window with it for the cricket. The last over was too much for it.' },
}
