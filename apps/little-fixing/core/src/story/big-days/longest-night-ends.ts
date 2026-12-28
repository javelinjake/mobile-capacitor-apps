import type { BigDayEnd } from './types'
import { tell, voice } from '../say'

const bex = voice('Bex')
const ida = voice('Ida')

/** How the Longest Night ends: on the hill, under the tree with Ida, under the tree without her, or without you. */
export const ends: Record<string, BigDayEnd> = {
  'lit': {
    inShort: 'It ended on the hill, with the light going round.',
    says: [
      tell('The light goes out over the sea, and comes back round over everybody. Nobody says anything for a bit.'),
      ida('There. That’s what it’s for. I used to say it was for the ships.'),
      bex('You did that. All of that, down there. I’m not going to go on about it. I’m going to stand here, though.'),
    ],
    after: {
      Bex: ['You can see our kitchen. I left the light on. I always think a house looks nicer when it’s expecting you.', 'Every time it comes round I count us all. Every time, we’re all here.'],
      Ida: ['I drew that. On a table, with a pencil. And look at it. It hasn’t got the faintest idea.', 'I’ve sat up here on this night more times than I can count. I never once turned round to see who else was.'],
      Len: 'She used to come round every nine seconds. She still does. I’ve been counting. I never stopped, really.',
      Mags: 'You can see it from PORTUGAL! You CAN’T! But if you COULD! I’d be there, WAVING!',
      Wren: 'It goes over us and then it goes over the sea and then it goes over us. I say “hello” every time. It’s polite.',
    },
    nextDay: {
      Bex: 'I’ve still got the hill in my shoes. I’m not going to clean them. Not today.',
      Ida: 'My knees went up that hill last night, and they’ve not come back. It was worth it. Don’t tell them.',
      Arthur: 'The light ran to time all night, and nobody missed it. I’ve never had a service like it.',
    },
    lastYear: {
      Bex: 'We’ll go up the hill again, this time. I’ve got better socks. That’s all I’d change.',
      Ida: 'I’ve put a cushion out on the bench. It’s for you. It’s been out since last year.',
      Joyce: 'I told the bees about the hill last year, dear. They’ve asked if you’re doing it again.',
    },
  },
  'next-year': {
    inShort: 'It ended under the tree, and Ida said, “Next year, then.”',
    says: [
      tell('There are lamps all the way down to the harbour. And past that, where the lighthouse is, it’s just dark.'),
      ida('Next year, then.'),
      tell('She isn’t sad about it. She says it the way you’d say “pass the salt”. Then she passes you the soup.'),
    ],
    after: {
      Bex: ['It was lovely, love. I kept looking over at the lighthouse. I wasn’t minding. I was only looking.', 'I’ve never seen this street so late. It looks like it’s been waiting to be asked.'],
      Ida: ['It’s not going anywhere, that lighthouse. It’s very good at that. It’ll keep.', 'I didn’t come to see a light. I came to see who’d be standing about in the dark. It was everybody.'],
      Len: 'You can see where she’d be, if she was on. I looked. Good spot for one. Always was.',
      Noor: 'I’ve written “lighthouse” in next year’s diary. In pen. I never write in pen.',
    },
    nextDay: {
      Bex: 'She said “next year”, did you hear? She’s not said that about anything since I’ve known her.',
      Ida: 'I meant it, about next year. I don’t say it to be nice. I don’t say anything to be nice.',
      Pat: 'Ida had two bowls of soup and stayed until the end. I’m not saying anything. I’ve told everybody.',
    },
    lastYear: {
      Bex: 'Nan said “next year, then”. That’s this one, love. I’ve been thinking about it since June.',
      Ida: 'I believe I said “next year”. Well. Here it is. No rush. It’s a long night.',
      Len: 'She said “next year”, last year. I’d not hold anybody to it. I’ve kept the evening free, though.',
    },
  },
  'up-there': {
    inShort: 'It ended under the tree, looking up at one window on the hill.',
    says: [
      tell('Everybody’s lamp is lit. And right up on the hill, where nobody lives, there’s one small window lit as well.'),
      bex('I always thought that was a star. Look at it. It’s got curtains.'),
      tell('Bex waves, in case. After a while, the window goes dark. Then it comes on again. Then she’s very quiet.'),
    ],
    after: {
      Bex: ['It went off and on. That’s a wave, isn’t it? If you’ve only got the one lamp, that’s how you’d do it.', 'I’m going to leave our kitchen light on tonight. So there’s somebody to look at.'],
      Pat: 'I’ve taken letters up as far as that gate for years. They’re always gone by the morning. I’ve said too much.',
      Len: 'Folk say there’s nobody up there. Folk’ve never looked at this time of night. I have.',
      Wren: 'There’s somebody on the hill with a lamp! I want to see if they’ve got a telescope! I would!',
    },
    nextDay: {
      Bex: 'I looked, first thing. You can’t see the window in the day. It’s only a hill, with a hat on.',
      Pat: 'There was one for the hill this morning. I put a biscuit in with it. It’s Christmas.',
    },
    lastYear: {
      Bex: 'I’m going to wave at that window again. I’ve been practising with the kitchen light. It’s an art.',
      Len: 'I had a look, last night. It’s still lit, up there. I’d bring a flask, this year. For the walk.',
    },
  },
  'early': {
    inShort: 'You went home early, and they left your lamp on.',
    says: [
      bex('Off you go, love. You’ve done your round. We’ll put the rest of them on for you.'),
      tell('You go to bed with the curtains open. The last thing you see is a great many small lights, not needing you.'),
    ],
    after: {
      Bex: ['Go on up, love, you look done in. It’s a long one. That’s the whole point of it. Nobody does all of it.', 'I’ll tell you who was last. It’ll be Dev.'],
      Dev: 'You can go to bed. Honestly. I’ve got this one. It’s what I’m for.',
    },
    nextDay: {
      Bex: 'We left yours on, love. It was still going at breakfast. It looked ever so small, and ever so pleased.',
      Sunita: 'You missed the end, love. It was exactly like the middle, only with the washing-up.',
      Mags: 'Went to BED, did you? QUITE right! Somebody’s got to be AWAKE today! It isn’t ME!',
    },
    lastYear: {
      Bex: 'You had an early night, last year. There’s a chair out for you this time. It’s got a blanket on.',
      Dev: 'If you get tired this year, come and stand by me. I’ll do the staying up. You just lean.',
    },
  },
}
