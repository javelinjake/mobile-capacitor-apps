import type { QuestWords } from './types'
import { tell, voice } from '../say'

const cole = voice('Mr Cole')

export const ghostsFriend: QuestWords = {
  name: 'The ghost’s friend',
  asks: [
    cole('My ghost has begun to sigh. Between customers. I’m not concerned. I merely timed it.'),
    cole('He isn’t lonely. He’s a sheet on a spring. I only wondered what one would cost. A second one.'),
  ],
  asksAgain: [cole('He sighed again, on the hour. I wasn’t listening. I happened to be standing very close.')],
  about: 'Mr Cole’s ghost is not lonely. Mr Cole would like that made clear.',
  yes: [cole('If you must. Go and look at him. Don’t say I sent you. He’ll think I’m soft.')],
  notNow: [cole('Good. Excellent. Leave us to our gloom. We’re very happy in it.')],
  steps: [
    {
      kind: 'look',
      label: 'Look in the dark end',
      next: 'Look in on the ghost, in Mr Cole’s arcade',
      waiting: 'The dark end. If he waves, he’s being ironic.',
      says: [
        tell('He pops up, sees that it’s only you, and doesn’t bother with the arms.'),
        tell('He sighs. There’s a gap next to him, just the size of a ghost. Somebody’s swept it.'),
      ],
    },
    {
      kind: 'choose',
      question: 'He needs somebody to work with. Somebody frightening, or somebody he can look after.',
      next: 'Tell Mr Cole what sort of ghost',
      waiting: 'I have no preference. I’ve drawn fourteen of them, but that was for something else.',
    },
    {
      kind: 'make',
      part: 'second-ghost',
      thing: 'the gap',
      carry: 'the second ghost',
      where: 'on the ghost train, in the arcade',
      broken: 'A dark corner, very clean, with one spring in it and nobody on the end.',
      waiting: 'There’s a gap beside him. Measure that. I shall be over here, not caring.',
      measured: 'A small dry corner in the dark, and nobody’s to touch him. Mr Cole’s kept the tin of glowing paint.',
      fitted: [tell('Mr Cole does the paint himself, with his tongue out. Then he turns the lights off. Oh.')],
      cracked: 'The new one has come apart at the sheet. The old one’s holding the bit. Another. Quickly.',
      looksWrong: { droops: 'The new ghost has started to droop. It looks like somebody’s told it something sad.' },
    },
  ],
  answers: {
    frightening: {
      label: 'A frightening one',
      about: 'Twice the teeth, and a proper wail',
      says: [cole('Horrible. Yes. Really horrible. Somebody he can look up to.')],
      ends: [
        cole('They did a double act. A man left his shoes. He’s written asking us not to send them back.'),
        cole('He has stopped sighing. He’s practising. I can hear them from upstairs. It’s unbearable. It’s lovely.'),
      ],
      after: 'Two ghosts, going up together. The new one does the wail. The old one looks on, extremely proud.',
      called: 'the two ghosts',
    },
    frightened: {
      label: 'A frightened one',
      about: 'It’s scared of you, and most things',
      says: [cole('A ghost who’s afraid. Of the public. I’ve never felt so understood.')],
      ends: [
        cole('He holds its hand. When the car comes. He pats it. I had to go and count some change.'),
        cole('The children come out whispering, so as not to upset it. I’ve sold out of tickets. How ghastly.'),
      ],
      after: 'Two ghosts. The small one hides behind the big one until you’ve gone by. Then it waves.',
      called: 'the two ghosts',
    },
  },
}
