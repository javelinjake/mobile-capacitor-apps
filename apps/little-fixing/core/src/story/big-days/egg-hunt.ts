import type { Line } from '../types'
import type { BigDayWords } from './types'
import { tell, voice } from '../say'
import { eggWords, hardWords, huntWords, seekerWords } from './egg-hunt-game'
import { hidingWords } from './egg-hunt-places'

const marta = voice('Marta')
const joyce = voice('Joyce')

/** The longest there is of whatever goes in the gaps, so that `check` reads every line as long as it can be. */
const filled = (words: string): Line => tell(words.replaceAll('{who}', 'Mrs Lall').replaceAll('{number}', 'Eleven').replaceAll('{place}', hidingWords['cup-sign']!.name))

/** April. You hide, they look. Marta runs it, because it is the one day of the year when nobody can find her either. */
export const eggHunt: BigDayWords = {
  news: {
    Marta: [
      'It’s the Egg Hunt on Saturday, from ten. You hide them. The children look. I sit down.',
      'There are twelve, and you print half of them. Bright, clear or bouncy. The rest are ends of spools.',
      'If they’re too easy, it’s over in four minutes. I’m not saying anything. I’m only saying, I’ve got a book.',
    ],
    Wren: [
      'It’s the EGG HUNT on Saturday! Ten o’clock, outside! You do the hiding, and we’re not allowed to look at you!',
      'You’ve got to print six eggs. You can do bright, or clear, or bouncy. Don’t tell me which. Tell me which.',
    ],
    Pat: [
      'You’ll have heard about the Egg Hunt. Saturday, ten until one. I’ve put by the ends of three spools for you.',
      'Six are yours to print. Bright, clear, or the bouncy sort. I know what I’d do. I’m saying nothing.',
    ],
    Bex: [
      'It’s the Egg Hunt on Saturday, love, from ten. You hide twelve eggs up and down the street, and our garden.',
      'You’ll want six of your own to hide. Clear ones are wicked. The bouncy ones go for a walk.',
    ],
    Joyce: [
      'Egg Hunt on Saturday, from ten. You print half a dozen, and hide them, and then try not to look at them.',
      'Bright, clear or bouncy. There’s no wrong one. If you don’t get round to it, I’ve got some in a drawer.',
    ],
  },
  morning: 'It’s the Egg Hunt today, from ten, on the high street. Marta’s been out since eight, choosing a chair.',
  starts: 'Take the eggs',
  next: 'The Egg Hunt is on, by the railings on the high street',
  asks: [
    marta('There you are. They’re all looking at the sea. There’s the street, and the front, and your own garden.'),
    marta(huntWords.start),
  ],
  brought: [marta('And those six are yours. They’re lovely. They’re so lovely that I want you to make them really hard to find.')],
  lent: [joyce('You’ve no eggs, dear? Have mine. There’s six in this drawer. I brought the drawer.')],
  things: {
    'rug': {
      label: 'Look at the eggs',
      before: 'A rug, a chair, a flask, a book, and a basket with twelve eggs in it. Somebody’s ironed the rug.',
      after: 'Three baskets, in a row, and one book. The bookmark has moved on by four pages. It’s a record.',
    },
    'egg-box': {
      label: 'Look at the egg box',
      before: 'A box with five real eggs in it, and a gap. Sunita’s written “REAL” on each of them, and then “SORRY”.',
      after: 'Five real eggs. Somebody’s drawn a face on the one that says SORRY, and it looks a lot happier.',
    },
  },
  ends: {
    everybody: {
      inShort: 'Everybody found some.',
      says: [
        tell('Three people with eggs, comparing eggs. Nobody’s crying, and nobody’s being brave about it.'),
        marta('Do you know how long that was? I’ve read a whole chapter. I don’t know who anybody is, but I’ve read it.'),
      ],
      after: {
        Marta: 'All three of them have got some. I’ve been coming to this for years, and I’ve never had to share mine out.',
        Wren: 'I got mine because of my SYSTEM. And they got theirs because of THEIR systems. So everybody’s right.',
        Kit: 'That was basically perfect. I nearly tried.',
      },
      nextDay: {
        Marta: 'She’s got them on the windowsill in a row. She said good night to all of them. It took a while.',
        Pat: 'I hear that everybody got some. I’ve been asked to look into it. I said there’s nothing to look into.',
      },
      lastYear: {
        Marta: 'They all found some last year. I’ve brought a longer book.',
        Wren: 'We ALL got some last year. I’ve been thinking about where I’d look since then. It’s a different place.',
      },
    },
    two: {
      inShort: 'Two of them found some.',
      says: [
        tell('Two of them have got some, and the other one’s been given a turn of holding the baskets. It’s a big job.'),
        marta('That was forty minutes. I’ve had a cup of tea that was still hot. I’d forgotten that it’s nice.'),
      ],
      after: {
        Marta: 'They’re sharing them out. It’s taking longer than finding them did. I’m not going to help.',
        Len: 'One for you, one for me, that’s how it’s done. They’ve started again four times. Good arithmetic, that is.',
        Joyce: 'The bees do it the same way. Two find it, and then everybody’s found it.',
      },
      nextDay: {
        Marta: 'They swapped them all the way home. I think we’ve ended up with the same ones. She says that we haven’t.',
        Bex: 'I had them all in for a biscuit, love. Six eggs on the table. They each said that they’d won.',
      },
      lastYear: {
        Marta: 'It was forty minutes, last year. I’ve still got the end of that cup of tea. In my heart, I mean.',
        Len: 'Two of them had the lot, last year. Put some where the third one looks. That’s the trick, that is.',
      },
    },
    one: {
      inShort: 'Over in four minutes.',
      says: [
        tell('One of them’s got nearly all of them, in a jumper held out in front, and has just asked if there are more.'),
        marta('Four minutes. I’d only just found my glasses. No, it was lovely. It was a lovely four minutes.'),
      ],
      after: {
        Marta: 'It’s all right. They’ve started hiding them again themselves. I’ve found my page.',
        Kit: 'That was basically a race, and nobody told me. I’d have done my other shoe up.',
        Tomasz: 'I was only four minutes late! And it was over! That’s never happened to me with anything!',
      },
      nextDay: {
        Marta: 'We did it again at home, after tea. I hid them. One of them’s in my shoe. I found that one.',
        Mags: 'FOUR MINUTES! I’ve had sneezes that went on longer! I LOVED it!',
      },
      lastYear: {
        Marta: 'It was four minutes last year. I’ve brought a magazine instead of a book. I’ve brought half a magazine.',
        Mags: 'Last year was the QUICK one! Do the quick one again! Or a SLOW one! I’m easy!',
      },
    },
    june: {
      inShort: 'Some will turn up in June.',
      says: [
        tell('They’ve found a glove, forty pence, two marbles, a snail, and hardly an egg. They’re thrilled.'),
        marta('They’ve been so quiet. I had to go and check. It’s the best morning I’ve had since I came here.'),
      ],
      after: {
        Marta: 'An hour. A whole hour. I read the book, and then I read the back of the book. Never tell them where they are.',
        Wren: 'We didn’t find them, so it’s still GOING. It’s going to be going for WEEKS. It’s the best one ever.',
        Noor: 'Nothing was found, so there’s nothing to fill in. I’ve had a very nice sit down.',
      },
      nextDay: {
        Marta: 'She was up at six this morning, looking. In next door’s garden. I had a lie-in. Thank you.',
        Len: 'Found an egg in my boot. Not one of yours. No idea, that is.',
      },
      lastYear: {
        Marta: 'I’m still finding last year’s. There was one in the washing machine. I don’t ask.',
        Pat: 'You hid them so well, last year, that one was handed in to me in June. It’s got a ticket on it.',
      },
    },
  },
  left: [marta('You go, if you need to. I’ll let them loose on what there is. I wouldn’t tell them that there’s fewer.')],
  before: {
    'Marta': 'I’ve asked for one thing on Saturday, and it’s a chair with a back.',
    'Wren': 'I’ve been practising. I found the remote, and Mum’s keys, and a sandwich from when it was COLD.',
    'Bea': 'I’m coming on Saturday, on the railcar. I’m nine, so I’m allowed to look for things.',
    'Kit': 'I’m basically too old for the Egg Hunt. I’ll be there at ten. I’ll be there at half past nine.',
    'Mrs Lall': 'I am told that there will be eggs on Saturday. I have polished the opera glasses. It is a coincidence.',
    'Bex': 'You could put one in with the beans on Saturday, love. I’d never look at a bean the same way again.',
    'Pat': 'I’ve been asked not to say where the eggs were last year. I’ve only told the people who asked.',
    'Len': 'Saturday. I’m not hiding any. I’m just sitting on a bench. If there’s one under it, there’s one under it.',
    'Arthur': 'Attention please. On Saturday I shall be standing very still, in a cap with a flat top. That is all.',
    'Fitz': 'I’ve a new hat for Saturday. It’s got a lot of room in it. I say no more. I’ll say it’s eleven inches.',
    'Sunita': 'Mine are real, love, on Saturday, so mind which ones you hide. We had a bit of an afternoon, one year.',
    'Joyce': 'They’ll do the looking on Saturday, dear. You’ve got the hard part. You’ve got to keep a straight face.',
    'Dev': 'I’ll be coming off nights on Saturday. If I say anything about an egg, it might be about an egg.',
    'Noor': 'There’s nothing in the rules about eggs. I read all of them, on Tuesday. I had such a nice Tuesday.',
    'Mags': 'I can’t play on Saturday! I know where they are, and I SHOUT it! Every year! It just comes OUT!',
    'Tomasz': 'Saturday! At ten! I’m going to be early! I’ve set four clocks! They’re all different!',
    'Ida': 'I’ll watch, Saturday. I’ve spent my life looking for things on the horizon. Don’t fuss. I won’t point.',
  },
  during: {
    'Marta': 'They’re on the rug, by me. Whenever you’re ready. I’m not going anywhere. I mean that. I’ve sat down.',
    'Wren': 'I’ve got my eyes shut, and my hands on my eyes. I can see your shoes. That’s ALL I can see.',
    'Bea': 'I’m counting. I’m up to four hundred and six. I started early, in case.',
    'Kit': 'I’m not looking. I’m basically just resting my eyes, in a sort of peeping way.',
    'Mrs Lall': 'I have my back to the street. I can see it perfectly well in Bex’s window. I shall try not to.',
    'Bex': 'There’s room on the cake plate, love. I’ve moved the scones over. I’m only saying.',
    'Pat': 'The top of the post box is free. So’s the letterbox. I’m a public servant. I can’t say more than that.',
    'Len': 'Lamp wants a leg up. I’m here till one. I’ve done two people and a cat today.',
    'Arthur': 'Attention please. This cap can take one egg. It has been tested. Mrs Lall used a scone.',
    'Fitz': 'Would you look at the size of this hat? The marrow says you could keep a family in there.',
    'Sunita': 'There’s a gap in that box, love. I had six. I’d only had one coffee, and I made an omelette.',
    'Joyce': 'Take your time, dear. If you wouldn’t mind, think of somewhere that isn’t a hive.',
    'Dev': 'I think that I’m asleep. There’s people counting at the sea. I’ll have my sandwich in a minute.',
    'Noor': 'I’m only here to see that everybody gets one. It isn’t a regulation. It’s just what I’d like.',
    'Mags': 'I’m not LOOKING! I’m going to hum! If you hear me humming, I’ve SEEN where you put it!',
    'Tomasz': 'I’m early! I’ve been here since yesterday! I thought it was yesterday!',
    'Ida': 'Go on, then. I’ve seen worse hiding places. I’ve sailed past them.',
  },
  after: {
    'Marta': 'I’ve got a cushion, and I’ve got my shoes off. If anybody asks, I’m counting the eggs.',
    'Wren': 'One of mine smells of post. I’m not going to say which. I’m going to let people SMELL.',
    'Bea': 'I’m having one egg on the way home for each stop. There’s only one stop. So I’ve got to choose.',
    'Kit': 'I let the little ones have the easy ones. Basically. I mean, I would have done.',
    'Mrs Lall': 'I knelt down. In the street. I have not told my knees who was responsible.',
    'Bex': 'You were terrible, love. You looked at every single one of them as they went by. I had to go in.',
    'Pat': 'I knew where all twelve were. I’ve never been so quiet for so long. I’ve had to lie down.',
    'Len': 'Good hiding, that was. I’ve known people hide things for the council that turned up quicker.',
    'Arthur': 'Attention please. I may now nod. Thank you for your patience.',
    'Fitz': 'I’ll be keeping the hat. She’s asked if she can sit under it. It’s very cool, under there.',
    'Sunita': 'I’ve counted mine, love, and I’ve got seven. I don’t know, either. I’m not cracking it.',
    'Joyce': 'Not a single one in a hive. I’m very grateful. So is whoever would have found it.',
    'Dev': 'I dreamed that you put an egg in my basket. And then I woke up. And then I had a sandwich, carefully.',
    'Noor': 'I saw you hide every one. I wrote it all down, and then I ate the piece of paper. I’ve never done that before.',
    'Mags': 'I didn’t say a WORD! Did you SEE me? I had to hold my own FACE!',
    'Tomasz': 'I found one! It was a stone! I’m going to keep it! It’s a very good stone!',
    'Ida': 'You’ve a good face for it. Nobody’d know. I knew. But nobody’d know.',
  },
  nextDay: {
    Wren: 'I looked under EVERYTHING this morning. Not for eggs. It’s just that now I know what’s under things.',
    Kit: 'I keep basically looking behind stuff. I looked behind a door. There was a room there.',
    Sunita: 'It’s hatched, love. The seventh one. It’s a sock. I think somebody’s having me on.',
    Bex: 'I went to water the beans, and I counted them. I’ve never counted a bean before. You’ve changed me, love.',
    Mags: 'I told a lamp post where they all were! At midnight! I had to tell SOMEBODY!',
  },
  missed: {
    Marta: 'You missed the eggs. I hid them. I hid them so badly that they were still in the basket.',
    Wren: 'You missed the EGGS. Mum did the hiding. She put them all behind her chair, and sat on it.',
    Joyce: 'We managed, dear. I’ve kept you an egg. It’s a real one. You’ll want to eat it by Thursday.',
    Pat: 'You weren’t at the eggs, I hear. Nobody’s said a word about it. I’ve asked everybody.',
    Bex: 'I kept looking in the beans for one of yours, love. There’s always next year. The beans’ll be there.',
  },
  prints: {
    'eggs-bright': { carry: 'the bright eggs', about: 'For the Egg Hunt, on Saturday. Spots and stripes. No harder to see than wherever you put them.' },
    'eggs-clear': { carry: 'the clear eggs', about: 'For the Egg Hunt, on Saturday. You look straight through them. Harder to find, anywhere.' },
    'eggs-bouncy': { carry: 'the bouncy eggs', about: 'For the Egg Hunt, on Saturday. They won’t stay where they’re put. They go on to the next place.' },
  },
  also: {
    ...Object.fromEntries(Object.entries(hidingWords).map(([id, { put, past, found }]) => [id, [tell(put), filled(past), filled(found)]])),
    ...Object.fromEntries(Object.entries(seekerWords).map(([who, { thinks, sets, past, found, back }]) => [who, [...Object.values(thinks), sets, ...past, ...found, ...Object.values(back)].map(filled)])),
    eggs: Object.values(eggWords).map(({ about }) => tell(about)),
    hard: Object.values(hardWords).map(tell),
    hunt: Object.values(huntWords).map(filled),
  },
}
