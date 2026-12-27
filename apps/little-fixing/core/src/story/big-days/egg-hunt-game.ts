import type { EggKind, Hardness, Where } from '../../games/egg-hunt'

/** What is said on the page of the Egg Hunt: the eggs, how hard a place is, and three people who are sure that they know. */

export const eggWords: Record<EggKind, { name: string, about: string }> = {
  bright: { name: 'Bright', about: 'Bright ones, with spots and stripes. They’re just as hard to see as the place you put them.' },
  clear: { name: 'Clear', about: 'Clear ones. You look straight through them, and so will everybody. Harder, anywhere.' },
  bouncy: { name: 'Bouncy', about: 'Bouncy ones. They won’t stay put. When nobody’s looking they’ll go on to the next place along.' },
  silk: { name: 'Shiny', about: 'Shiny ones. You can see them from the harbour. Easier, anywhere.' },
  wood: { name: 'Wooden', about: 'Wooden ones. Put one next to something wooden, and it’s as good as gone.' },
  glow: { name: 'Glowing', about: 'Glowing ones. Put one somewhere dark, and it gives itself away.' },
}

export const whereWords: Record<Where, string> = { high: 'up high', low: 'down low', inside: 'inside things', food: 'by some food' }

export const hardWords: Record<Hardness, string> = {
  1: 'Anybody would see it there.',
  2: 'They’d have to be looking.',
  3: 'They’d have to really look.',
  4: 'Nobody’s ever going to see it there.',
}

export const huntWords = {
  start: 'Twelve eggs, and three of them looking. Hide them well. I’ve got a chair, a flask and a book.',
  asked: 'I asked each of them where they’d look, and they told me. They always do. It’s their one weakness.',
  ready: 'That’s the lot. Shall I let them go? I’ve just this minute poured this.',
  old: '{who} stops. This one’s got moss on. It’s last year’s. It was {place} all that time.',
  moved: 'A bouncy one’s moved on, while nobody was looking. It’s {place} now.',
  more: 'That makes {number}, with the ones on the way there and the ones on the way back.',
  oneLeft: 'And there’s one that nobody’s found. It’s {place}. You’re the only one who knows.',
  moreLeft: '{number} are still out there. One of them’s {place}, and will be this time next year.',
} as const

/** What somebody who looks for eggs has to say about it. */
export interface SeekerWords {
  /** Where they are, of course. */
  thinks: Record<Where, string>
  sets: string
  /** Having walked straight past one. */
  past: readonly string[]
  found: readonly string[]
  /** Back, with a few, or with one, or with something else. `{number}` is a word. */
  back: { some: string, one: string, none: string }
}

export const seekerWords: Record<string, SeekerWords> = {
  'Wren': {
    thinks: {
      high: 'They’ll be UP. Everybody hides things up, because they think I’m short. I’m not short. I’m new.',
      low: 'Down LOW. It’s where I’d put them. And I’m the best at it, so it’s where they’ll be.',
      inside: 'They’ll be IN things. If a thing’s in a thing, it’s twice as hidden. That’s maths.',
      food: 'Near FOOD. You have to put your sandwich down to hide an egg, and then you forget which is which.',
    },
    sets: 'Ready, steady, WREN!',
    past: [
      'I’ve looked there. I looked at it with BOTH eyes.',
      'It’s not here. I’d know. I’d have a FEELING.',
      'Why’s everybody laughing? I’m asking properly.',
      'I’m not lost. I’m being THOROUGH.',
      'I can hear one. I just can’t hear where.',
    ],
    found: [
      'I KNEW it! I’ve known since breakfast!',
      'Got one! It was trying to look like something else!',
      'I wasn’t even looking THERE! I was looking next to there!',
      'There you are! Did you think I’d forgotten you?',
      'It’s MINE! I’ll share it. But first it’s mine.',
    ],
    back: {
      some: '{number}! I’m going to give them all names. This one’s Len.',
      one: 'I got ONE. It’s the best one. You can tell, because it’s the one I’ve got.',
      none: 'No eggs. But I found a snail, and he’d been missing for AGES.',
    },
  },
  'Bea': {
    thinks: {
      high: 'I’m going to look up. There’s a lot more up when you’re nine.',
      low: 'Down low. I’m the nearest. I’ve been nearest to the floor for ages.',
      inside: 'Inside things. It’s where my drum keeps all its noise.',
      food: 'By the food. I’m not hungry. I’m only saying, that’s where I’ll be.',
    },
    sets: 'I’ve counted to a hundred. I did it in fifties.',
    past: [
      'No. I’ve looked, and I’ve looked again. That’s two looks.',
      'I’d have found one here when I was eight.',
      'If I stand very still, it might come to me.',
      'You’d tell me if I was warm. Your face has gone a funny shape.',
      'I’m not stuck. I’m giving it a chance.',
    ],
    found: [
      'There! I’m going to tell Mum that I found it on purpose.',
      'Got it. It’s like finding a drum, but smaller.',
      'It was just sitting there! Being an egg!',
      'I walked right up to it, and it didn’t even run.',
      'That’s one for me. I’m doing them in ones.',
    ],
    back: {
      some: '{number}! I’m going to put them in order of how brave they were.',
      one: 'One’s good. You can hold hands with one.',
      none: 'None! That’s the most none I’ve ever found.',
    },
  },
  'Kit': {
    thinks: {
      high: 'They’re basically going to be high up. And I’m tall. I won’t even have to take my hands out.',
      low: 'Low down, basically. I’ll be sitting down anyway. But I’m not, like, digging.',
      inside: 'It’s always inside something. I lost a shoe like that. I’m not turning anything upside down, though.',
      food: 'I’m starting where the food is. That’s not even about the eggs. That’s basically just my route.',
    },
    sets: 'Right. Stand back. Basically, this is how it’s done.',
    past: [
      'I’ve basically checked this whole side. With my mind.',
      'I’d bet my chips there’s nothing here. If I had any left.',
      'I’m not being funny, but did anybody actually hide any?',
      'It’s all about the angles. This isn’t one of them.',
      'I’ve basically finished. I just haven’t found them yet.',
    ],
    found: [
      'Easy. I was only doing up my shoe.',
      'Basically, I felt it looking at me.',
      'That’s experience, that is. I was ten once.',
      'Found it. Does it come with anything?',
      'I thought that was a bread roll. I’m not even sad.',
    ],
    back: {
      some: '{number}. Basically, I could do this for a living.',
      one: 'One. It’s about quality. That’s basically my whole thing.',
      none: 'No eggs. But I did find forty pence, so basically I won.',
    },
  },
  'Mrs Lall': {
    thinks: {
      high: 'One looks up. I have brought the opera glasses, and it would be a waste to point them at a drain.',
      low: 'One looks down. I have been looking down on this street for forty years. From the second floor.',
      inside: 'One looks inside. In my experience, whatever has been lost is in the teapot.',
      food: 'One looks near the cake. It is not greed. It is a system.',
    },
    sets: 'Hold my handbag. No. With both hands.',
    past: [
      'There is nothing here. One would have noticed. One notices.',
      'I have looked in every likely place. I shall now begin on the insulting ones.',
      'I can see what Pat is having for lunch. It is not relevant.',
      'Somewhere in this street there is an egg that thinks it is cleverer than I am.',
      'I am not lost. I am letting it relax.',
    ],
    found: [
      'I have it. I should like that written down.',
      'One does not squeal. One has considered it.',
      'There. I shall be unbearable until Tuesday.',
      'I saw that one from my window on Thursday. I did not like to say.',
      'It had been looking at me for some minutes. I looked back.',
    ],
    back: {
      some: '{number}. I have not enjoyed myself so much since I was asked not to.',
      one: 'One egg. One is also what I call myself. I feel that we understand each other.',
      none: 'I did not find any. I did not find them with great dignity.',
    },
  },
}
