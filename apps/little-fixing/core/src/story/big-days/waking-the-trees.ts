import type { Line } from '../types'
import type { BigDayWords } from './types'
import { TREES } from '../../games/waking-the-trees'
import { tell, voice } from '../say'
import { beaWords, fitzWords, NOISES, QUIET, treeWords } from './waking-the-trees-game'

const joyce = voice('Joyce')
const fitz = voice('Fitz')
const bex = voice('Bex')

/** January. Three apple trees in the snow, a lantern in each, and everybody with something to bang. People really do this. */
export const wakingTheTrees: BigDayWords = {
  news: {
    Joyce: [
      'We’re waking the trees on Saturday, from five. You make a noise at them, and they start to think of apples.',
      'It’s been done for hundreds of years. Nobody’s ever checked that it works. Nobody’s ever dared stop.',
      'Fitz has his saucepan. What it wants is a rattle, if you’ve a printer resting. I’ve got the dried peas.',
    ],
    Fitz: [
      'It’s Waking the Trees on Saturday, five o’clock, up here. I’ll be on the pan. I’ve been asked to be.',
      'I knock a bit on the pan, and you knock it back. The trees like to know that there’s two of you.',
      'If you’d a rattle, now, a printed one, that’d be grand. With peas in. They’re no relation of the marrow’s.',
    ],
    Len: [
      'Waking the Trees, Saturday. Five o’clock, up the allotments. You make a noise at a tree. It works.',
      'Bring something that rattles. I’ve got a knee, but a printed one’d be louder.',
    ],
    Pat: [
      'It’s the trees on Saturday, at the allotments, from five. Somebody’s bought a saucepan. That’s all I’ll say.',
      'You want a rattle for it. I could tell you who’s got one already, but it’s nobody. So print one.',
    ],
    Bex: [
      'It’s Waking the Trees on Saturday, love, from five, up at the allotments. It’s pitch dark. It’s lovely.',
      'You’ll want something to make a noise with. You could print a rattle, if one of your machines is free.',
    ],
  },
  morning: 'It’s Waking the Trees today. That’s up at the allotments, from five, when it’s properly dark.',
  starts: 'Wake the trees',
  next: 'Waking the Trees is on, up at the allotments',
  asks: [
    joyce('There you are. Three of them, and all fast asleep. We do them one at a time, so nobody gets a fright.'),
    fitz('I’ll knock on the pan, and you knock the same back to them. Four, and then six, and then eight.'),
  ],
  brought: [joyce('And you’ve made the rattle. Listen to that. Those are last year’s peas. They’ve waited all year to be a noise.')],
  lent: [bex('You’ve nothing to bang, love! Have my second best saucepan. And the spoon. I’ve never split them up.')],
  things: {
    trees: {
      label: 'Look at the trees',
      before: 'Two small trees, in tubs, and a lantern on each that nobody’s lit. There’s a label: “Not before five.”',
      after: 'Two small trees, in tubs, wide awake, with their lanterns lit. One’s had its drink, and it’s leaning.',
    },
    toast: {
      label: 'Look at the toast',
      before: 'A jug for the trees, and a pile of toast. The toast goes up in the branches, for the robins. One’s early.',
      after: 'There’s one bit of toast left. A robin’s sitting on it, so that nobody has it by mistake.',
    },
  },
  ends: {
    all: {
      inShort: 'You woke all three.',
      says: [
        tell('Joyce gives each of them a drink, and Dev puts the toast up. Three lanterns, all lit. Nobody goes home.'),
        joyce('All three, and nobody grumpy. We’ll have more apples than we know what to do with. We always do.'),
      ],
      after: {
        Joyce: 'Listen. No, after that. That’s them, awake. It sounds like nothing, but it’s a different nothing.',
        Fitz: 'You’d the waits just right. That’s all music is, the waits. The rest of it’s only saucepans.',
        Wren: 'It opened its EYES. Everybody says that’s just knots. You saw it, though. You saw it, didn’t you?',
      },
      nextDay: {
        Joyce: 'I went up first thing with my tea, and all three lanterns were still going. I said good morning.',
        Pat: 'I’ve been told all about the trees today, by five people. I was there for it. It’s got louder.',
        Ida: 'Couldn’t see Saturn for the noise. He’ll be back. Good trees, though.',
      },
      lastYear: {
        Joyce: 'You woke all three last year, and I had eleven pies off the one. So it works. I wasn’t checking.',
        Fitz: 'Three out of three, last year. They’ll be listening out for you. They don’t forget, trees. They’ve rings.',
      },
    },
    most: {
      inShort: 'You woke two, and one had a lie-in.',
      says: [
        tell('Two lanterns. And then the third goes on, all by itself, as if it had been just about to anyway.'),
        joyce('There. Two for you, and one that wanted it to be its own idea. I’ve worked with people like that.'),
      ],
      after: {
        Joyce: 'One of them always has a lie-in. It never seems to do the apples any harm. I’ve thought about that.',
        Fitz: 'Two’s grand. And you want the one that got away. It’s the one that you’ll be telling people about.',
        Dev: 'One of them had a lie-in, and nobody shouted at it. I’ve never felt so at home in a field.',
      },
      nextDay: {
        Dev: 'I sat with the one that slept in, after. We didn’t talk. We’ve got a lot in common.',
        Bex: 'Two of them straight up, and one that had to be left to it. That’s most houses, love.',
      },
      lastYear: {
        Joyce: 'It was two and a lie-in, last year. The lie-in had the best apples. I haven’t told the others.',
        Fitz: 'You’d two of them last year. Listen for the waits, that’s all it is. You’ve a whole year’s waiting in you now.',
      },
    },
    one: {
      inShort: 'You woke one, and it woke the others.',
      says: [
        tell('One lantern. It creaks. After a bit the next one creaks back, and by half past they’re all at it.'),
        fitz('You only ever need the one. After that they gossip.'),
      ],
      after: {
        Joyce: 'One’s plenty. You tell one, and it tells the rest. It’s how I find out anything.',
        Pat: 'So one of them woke up, and went and told everybody. I’m saying nothing, but I like that tree.',
        Marta: 'It only took one of them to be up, and then they were all up. I could have told you that.',
      },
      nextDay: {
        Joyce: 'All three of them are up. You’d never know which was first. I know, but I wouldn’t say, in front of them.',
        Pat: 'I went up there with a letter, and they went quiet. All three of them. I know what that means.',
      },
      lastYear: {
        Joyce: 'You woke one last year, and it did the rest. I’ve put it at the front again. It’s been looking forward to it.',
        Fitz: 'Last year you woke the one, and it did our job for us. I’d a very easy evening. Do that again, if you like.',
      },
    },
    none: {
      inShort: 'Fitz dropped the pan, and that did it.',
      says: [
        tell('Not a twig. It’s so quiet that everybody hears Fitz drop the pan on his foot, and what he says next.'),
        tell('All three lanterns go on at once.'),
        joyce('Well. We won’t write down what woke them. But it’s the quickest that it’s ever been done.'),
      ],
      after: {
        'Joyce': 'I’ve been doing this for thirty years, and it’s never once been a foot.',
        'Fitz': 'It’s a very heavy pan. I’d like it put down somewhere that it worked.',
        'Mrs Lall': 'I did not hear the word. I have written it down, so that I shall know which word I did not hear.',
        'Wren': 'What does it mean, what Fitz said? I’ve asked nine people. They’ve all gone to look at the toast.',
      },
      nextDay: {
        Fitz: 'It’s only the one foot. It’s grand. I’ve had it up on a cushion, and she’s been very good about it.',
        Pat: 'Six people have told me what Fitz said. They all whispered it. You could hear them across the road.',
        Joyce: 'I’ve told the bees what happened. I left out the word. They hummed as if they knew.',
      },
      lastYear: {
        Joyce: 'It was Fitz’s foot that woke them, last year. I’ve asked him to bring a smaller pan.',
        Fitz: 'I’ve my good boots on, this year. Just in case it comes to that again.',
      },
    },
  },
  left: [joyce('You get into the warm. We’ll see to the rest of them. They’re not going anywhere, and nor’s Fitz.')],
  before: {
    'Joyce': 'I’ve told the bees about Saturday. You have to tell them things. They said they’d stop in.',
    'Fitz': 'I’ve been practising on the pan. The marrow’s heard all of it. She’s asked me nicely to do it further off.',
    'Len': 'Saturday. You stand in a field, in the dark, in the snow, and shout at a tree. It’s better than it sounds.',
    'Pat': 'Four people have asked me what you wear to wake a tree. I said boots. I didn’t say who was asking.',
    'Wren': 'Do trees snore? I put my ear on one and it was just cold. I’m going to ask it again on Saturday.',
    'Marta': 'I’m allowed to shout on Saturday. Out loud, in a field. I’ve been looking forward to it since June.',
    'Dev': 'I’m doing the toast for Saturday. It’s for the robins. I’ve never cooked for a robin. I’m quite nervous.',
    'Sunita': 'They pour apple juice on an apple tree, love, on Saturday. I try not to think about it for too long.',
    'Mrs Lall': 'I shall attend on Saturday. One does not shout at a tree. One speaks to it firmly, from quite close by.',
    'Bex': 'I’ve looked out the big scarf for Saturday, love. It’s for you. Well, it’s for whoever’s nearest.',
    'Arthur': 'Attention please. There will be a noise at the allotments on Saturday. It is not a train. We apologise.',
    'Tomasz': 'I’ve woken whole streets by accident! On Saturday I’m ALLOWED! I’m going to be so early!',
    'Ida': 'Saturday. Noise, on the one clear night. I’ll come. If I’m making it, I can’t complain about it.',
    'Bea': 'Fitz wrote to us for a drum. That’s me. I’m a drum. I’ve been told I can come on my own if I’m with Mum.',
  },
  during: {
    'Joyce': 'They’re all yours, when you’re ready. They’ve been asleep since November. They won’t mind a minute.',
    'Fitz': 'Never mind counting the knocks. Listen for the waits. It’s the waits that a tree hears.',
    'Len': 'I’m on dustbin lid. I’ve been asked to save it for the end. Twice.',
    'Pat': 'Everybody’s brought something to bang. I wouldn’t like to say who’s brought a cheese grater.',
    'Wren': 'I’ve got a whistle AND a bucket. I’m only allowed one at a time. Who decided that?',
    'Marta': 'I’ve brought two wooden spoons, and nobody’s asked me for either of them. It’s a very good night out.',
    'Dev': 'I can’t shout at something that’s asleep. It’s the one rule I’ve got. So I’m on toast.',
    'Sunita': 'There’s hot apple juice in the flask, love. Stand with your back to the trees when you drink it.',
    'Mrs Lall': 'I have brought my dinner bell. One has never rung it at anything with roots.',
    'Bex': 'Come here, love. Scarf. There. Now you look as if you mean it.',
    'Arthur': 'Attention please. The trees will shortly be woken. Would all trees please stand clear of the lanterns.',
    'Tomasz': 'I’ve been here since three! I’ve had to be quiet for two HOURS! Is it now? Is it nearly now?',
    'Ida': 'I’ve a pan lid. I shall do it once, and then I’m going to stand here. Don’t fuss.',
    'Bea': 'My drum’s bigger than me if I crouch. Listen for it. It’s where the bits start.',
  },
  after: {
    'Joyce': 'I’ll stop up here for a while. You don’t like to go straight off, when somebody’s only just woken up.',
    'Fitz': 'I’ll be up here a while yet. You can’t wake somebody and then just go home. It’s bad manners.',
    'Len': 'Hit the lid. Once. Been saving that up since Easter. That’ll do me.',
    'Pat': 'Nobody’s saying anything. It’s ever so nice. I give it about a minute.',
    'Wren': 'What happens if you wake up the wrong tree? What if you did the whole wood?',
    'Marta': 'I shouted. It went right across the field and it didn’t say “Mum” back. I might do another.',
    'Dev': 'Nine robins. I counted. They like it done on both sides, and they don’t say thank you. I’m so happy.',
    'Sunita': 'I’ve given the trees the last of the flask, love. It’s their family. They ought to say goodbye.',
    'Mrs Lall': 'It was not shouting. It was projecting. I could be heard, I believe, from the harbour.',
    'Bex': 'Look at everybody’s faces, with the lanterns. I’m not crying, love. It’s the cold. It gets in my eyes.',
    'Arthur': 'Attention please. The trees are awake. They are running one hundred and four years late. That’s all right.',
    'Tomasz': 'That was SO loud! I ran round the field twice, just from being pleased!',
    'Ida': 'Cloud’s gone. Look up. No, don’t say anything. That’s Orion. He’s been watching the whole thing.',
    'Bea': 'My arms have gone funny. It’s the good sort of funny. Can you hear a drum, or is that just my ears?',
  },
  nextDay: {
    Len: 'There’s a dustbin going about without a lid. I’ll not say whose. It died doing what it loved.',
    Marta: 'I’ve got no voice left. It’s been the quietest breakfast we’ve ever had. They did everything I pointed at.',
    Sunita: 'I’ve had robins at the café door since seven, love. Asking for Dev.',
    Tomasz: 'I dreamed I was a tree! I was on time for everything! I didn’t have to go to any of it!',
  },
  missed: {
    Joyce: 'We woke the trees without you. They’ll need doing again next year. They always drop off again.',
    Fitz: 'You missed the trees, but you’ll have heard us. They heard us in the next village. They sent a note.',
    Bex: 'I kept you some of the toast from the trees, love, and then a robin had it. He looked right at me.',
    Dev: 'It’s all right that you slept through it. I’m only saying. I’d have liked to.',
    Wren: 'You weren’t there and I got to use the whistle AND the bucket, because there was one spare.',
  },
  prints: {
    'tree-rattle': { carry: 'the rattle', about: 'For Waking the Trees, on Saturday. It’s got Joyce’s dried peas in it, and a very good handle.' },
  },
  also: {
    ...Object.fromEntries(TREES.map(({ id, who }): [string, Line[]] => {
      const { brings, wakes, liesIn } = treeWords[id]
      return [id, [{ who, words: brings }, tell(wakes), { who, words: liesIn }]]
    })),
    fitz: Object.values(fitzWords).map(fitz),
    bea: [voice('Bea')(beaWords)],
    noises: [...NOISES, QUIET].map(tell),
  },
}
