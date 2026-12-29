import type { QuestWords } from './types'
import { tell, voice } from '../say'

const tomasz = voice('Tomasz')

/** The clocks go forward at the end of March, so this is about then. */
export const fiveMinutes: QuestWords = {
  name: 'Five minutes',
  asks: [
    tomasz('The clocks change this week. I’ve got a watch! It was my grandad’s. I never look at it.'),
    tomasz('The strap’s gone, so now I’m carrying it. I looked at it by accident. I didn’t care for it.'),
  ],
  asksAgain: [tomasz('My watch is still ticking at me! I can hear it being right! No rush, though! I assume!')],
  about: 'It’s the week the clocks change, and Tomasz has a watch with no buckle.',
  yes: [tomasz('Great! It’s hanging up on the platform. It’s the thing that’s ticking at me.')],
  notNow: [tomasz('No problem! There’s plenty of time! I assume! I haven’t looked!')],
  steps: [
    {
      kind: 'make',
      part: 'watch-buckle',
      thing: 'the watch',
      carry: 'the buckle',
      where: 'on the platform, at the station',
      broken: 'An old steel watch, on a hook, with a strap and nothing to do it up with.',
      waiting: 'It’s on the hook on the platform. Careful! It knows what time it is.',
      measured: 'One strap and one tiny pin. It’ll turn on that pin all day, on somebody who’s always running.',
      fitted: [
        tell('It does up. Tomasz holds his arm out in front of him, as if it belongs to somebody else.'),
        tomasz('So that’s the time! It’s much later than I thought. It usually is.'),
      ],
      mended: 'Grandad’s watch, with a buckle on. It isn’t set yet. It’s guessing.',
      cracked: 'Buckle’s gone! I was running! I wasn’t late, I was just running! Have you got another?',
      looksWrong: {
        'droops': 'The buckle’s gone soft. The strap’s hanging down as if it’s had a long day.',
        'too-tight': 'The buckle squeaks on its pin. There’s a mallet next to the watch, which is keeping very still.',
      },
    },
    {
      kind: 'choose',
      question: 'It wants setting, and you’re the one holding it. He’s shut his eyes.',
      next: 'Set Tomasz’s watch, with him',
      waiting: 'I don’t mind what it says! I just need somebody else to do it!',
    },
  ],
  answers: {
    right: {
      label: 'Set it right',
      about: 'To the minute, by the station clock',
      says: [
        tell('You set it by the station clock. The two of them tick together, like people walking home.'),
        tomasz('Then I’ll know. Every time I look. Right. I might sit down first.'),
      ],
      ends: [tomasz('I was on time this morning. I didn’t know what to do. Nobody was there yet. I made tea.')],
      after: 'The watch’s hook. It’s empty. Tomasz is wearing the watch. He looks at it a lot, and waves.',
      called: 'the watch’s hook',
    },
    early: {
      label: 'Five minutes fast',
      about: 'A little bit in hand, wherever he is',
      says: [
        tell('You set it by the station clock, and then five minutes more. You don’t say. He doesn’t ask.'),
        tomasz('Is that the time? I’d better run! I love running! Thank you!'),
      ],
      ends: [tomasz('I keep getting there and having five minutes left over! I’ve been keeping them! I’ve got loads!')],
      after: 'The watch’s hook. There’s a note on it, from his grandad: “Five fast, always. Don’t tell him.”',
      called: 'the watch’s hook',
    },
  },
}
