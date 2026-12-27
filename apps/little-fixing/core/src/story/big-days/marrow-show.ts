import type { Save } from '../../rules/types'
import type { Line } from '../types'
import type { BigDayWords } from './types'
import { fromBookmark, poppedIn, showFor } from '../../games/marrow-show'
import { halfDone } from '../../rules/big-day-prints'
import { tell, voice } from '../say'
import { marrowLines, poppedWords } from './marrow-table'

const joyce = voice('Joyce')
const fitz = voice('Fitz')

/** You were there for that, whether or not you stopped for the rest: any that came off with a rosette on. */
function thatPopped(save: Save): Line[] {
  const show = showFor(save)
  const { rosettes } = fromBookmark(halfDone(save, 'marrow-show')?.bookmark)
  return poppedIn(show, rosettes).map(at => poppedWords[show[at]!.helped!.how](show[at]!.who))
}

/** September. Six marrows, one judge, and a cloth that has been ironed on both sides. */
export const marrowShow: BigDayWords = {
  news: {
    Joyce: [
      'It’s the Marrow Show on Saturday, at ten, up here. You’ve got callipers. So you’re the judge. I’m so sorry.',
      'They’re wide, marrows. You’ll want long jaws to go on the ends, if you’ve a printer that’s only humming.',
    ],
    Fitz: [
      'Saturday. Ten o’clock. The show. She has had her hair done. She hasn’t any hair. That’s how good it is.',
      'You are the judge. I shan’t speak to you until then. It wouldn’t be right. Print long jaws. Goodbye.',
    ],
    Pat: [
      'Marrow Show, Saturday, ten o’clock, at the allotments. I hear you’re judging. I hear it’s the callipers.',
      'They want long jaws on them. Your ordinary callipers’ll go round a leek. A marrow just looks at you.',
    ],
    Noor: [
      'The allotments ask for a judge on Saturday, at ten, with callipers. There is one pair. It is yours.',
      'You will need longer jaws, for marrows. There is a rule about string. The rule is no.',
    ],
    Sunita: [
      'You’re judging the marrows on Saturday, love? Ten o’clock, up at the allotments. You’ll be lovely.',
      'If you’re printing, they need longer jaws, your callipers. Some of us have been feeding ours.',
    ],
  },
  morning: 'It’s the Marrow Show today, up at the allotments, from ten. You’re the judge. Nobody else has callipers.',
  starts: 'Judge the marrows',
  next: 'The Marrow Show’s on, up at the allotments',
  asks: [
    joyce('Here’s our judge. Six of them. Measure what you like, and give out three rosettes. That’s the whole job.'),
    joyce('One other thing. Every year, somebody gives theirs a little help. This year I believe it’s two of them.'),
  ],
  brought: [tell('You clip the long jaws on to your callipers. It looks like something that would eat a bicycle.')],
  lent: [joyce('No long jaws? Wooden spoons, then, tied on with string. They’ve done every show since I had one bee.')],
  things: {
    table: {
      label: 'Look at the marrows',
      before: 'Six marrows on a white cloth, each with a card. They’ve all been polished. One of them’s been ironed.',
      after: 'Three rosettes, and six marrows, and people having their photograph taken with them. With the marrows.',
    },
    board: {
      label: 'Read the board',
      before: 'Everybody who’s ever won. There’s a column for second as well. They stopped writing it and put “Fitz, ditto”.',
      after: 'Everybody who’s ever won. Under second, there’s a new “ditto”. The paint’s wet, and it’s got a fingerprint.',
    },
    soup: {
      label: 'Look at the soup',
      before: 'A pan of marrow soup, for afterwards. All six of them have been turned to face the other way.',
      after: 'Marrow soup. It tastes of hot. Everybody’s being very polite, and there’s bread.',
    },
  },
  ends: {
    said: {
      inShort: 'You found the two, and you said so.',
      says: [
        tell('It goes very quiet, and then it doesn’t. The loudest laughing is from the two of them.'),
        joyce('Well measured, and well said. Nobody minds being found out by somebody with a proper pair of callipers.'),
        fitz('Second! And fairly second! There were two cheats, and I beat them both, and I am SECOND!'),
      ],
      after: {
        Joyce: 'You said it kindly. It’s a knack. I say it to bees.',
        Pat: 'I hear you told them to their faces. I hear their faces thought it was funny.',
        Fitz: 'All marrow! She is all marrow! You put callipers on her, and you said so! I may have it framed!',
        Noor: 'I’ve written it down as two “irregularities”. They’ve both asked for a copy.',
      },
      nextDay: {
        Pat: 'It’s all over the lane, about those two. They’re telling everybody themselves. It’s got better.',
        Joyce: 'Two people came to the hives this morning to say they were sorry. They said it to the bees.',
      },
      lastYear: {
        Joyce: 'You spoke up last year, and it’s done us good. Everybody’s been very careful to look honest since.',
        Pat: 'Last year you said it out loud. So this year they’re all up at six, polishing. You can hear it.',
      },
    },
    quiet: {
      inShort: 'You found the two, and you never said.',
      says: [
        joyce('Three rosettes, all in the right places. And two of them gone without. I did notice. I expect they have.'),
        tell('You shut your notebook. Across the grass, two people breathe out at exactly the same time.'),
        fitz('Second! I heard you thinking at that table. I shan’t ask. But I heard it. Second!'),
      ],
      after: {
        Joyce: 'You knew, didn’t you? You needn’t say. You’re very good at that.',
        Pat: 'I hear nothing happened. I don’t often hear that. I’m going to look into it.',
        Fitz: 'You looked at two of them for rather a long time. I saw. I was looking at them too. In envy.',
        Noor: 'Is there anything I should write down? No? I’ve written “no”. I’ve underlined it once.',
      },
      nextDay: {
        Pat: 'Two people have asked me what you’re like for cake. I said, why? They said, no reason.',
        Joyce: 'You kept somebody’s secret yesterday. It’ll keep. It’s like honey, that way.',
      },
      lastYear: {
        Joyce: 'I remember what you didn’t say, last year. So does everybody. It’s a very well known secret.',
        Pat: 'Last year nothing happened at the show. I’ve told that story a good forty times.',
      },
    },
    near: {
      inShort: 'Three marrows went home with rosettes.',
      says: [
        joyce('Three rosettes, on three honest marrows. That’s a good morning’s work, whatever else was on that table.'),
        fitz('Second! I felt it coming! It starts in the knees!'),
      ],
      after: {
        Joyce: 'There’s always something you don’t see, at a show. I once missed a melon.',
        Pat: 'I hear there was a bit more to one or two of those than met the eye. I hear it’s in a pocket now.',
        Fitz: 'She was magnificent. She was measured by a professional, and she never flinched.',
        Noor: 'The results are official. There’s a small “?” on them. I couldn’t tell you whose it is.',
      },
      nextDay: {
        Pat: 'Somebody was up at the allotments last night with a torch, looking for a bit of marrow. Not marrow. A bit.',
        Joyce: 'They’re talking about doing it again next year. They always say it as if it might not happen.',
      },
      lastYear: {
        Joyce: 'Last year there was something we all missed. It’s three times as long as its middle. That’s all I’ll say.',
      },
    },
    popped: {
      inShort: 'One of the rosettes came off, with a piece.',
      says: [
        tell('Nobody says anything. Somebody’s shoulders start going, and then everybody’s do.'),
        joyce('That’s the best one since the melon. Give it here. I’ll pin it on the next one along.'),
        fitz('I’ve moved UP! No. No, I’m second. I went up and I came down. What a morning!'),
      ],
      after: {
        Joyce: 'I haven’t laughed like that since the swarm in the post office.',
        Pat: 'I hear it went over two sheds. I was there, and I still like hearing it.',
        Fitz: 'For one moment I didn’t know where I was. Then I was second. I knew exactly where I was.',
        Noor: 'There was no form for that. There is now. It’s got a drawing on it.',
      },
      nextDay: {
        Pat: 'That story’s got to the station and back already. It’s three sheds now, and there’s a swan in it.',
        Joyce: 'Somebody’s put a very small rosette on the shed that it landed on. I think that’s right.',
      },
      lastYear: {
        Joyce: 'I still think about last year. I was telling the bees, and I had to sit down.',
        Pat: 'Everybody’s stood a bit further back this year. That’s after what happened last time.',
      },
    },
    left: {
      inShort: 'You left it to Joyce and some string.',
      says: [tell('Joyce finishes it off with a bit of string. String stretches. Everybody’s marrow has done very well.')],
      after: {
        Joyce: 'I did it with string, in the end. Everybody won. Except Fitz, who came second.',
        Fitz: 'Second, by string! I’ve been second by eye, and by thumb, and now by string! It’s a collection!',
      },
      nextDay: {
        Joyce: 'You had somewhere to be. The marrows didn’t. They’ve been very good about it.',
      },
      lastYear: {
        Joyce: 'It was string last year, when you had to go. I’ve put the string away. I’ve put it a long way away.',
      },
    },
  },
  left: [joyce('Off you go, then. I’ve got some string somewhere. They’ll still be marrows when you get back.')],
  before: {
    'Joyce': ['I’ve ironed the cloth for Saturday. Both sides. They can tell.', 'The bees aren’t entering. They’d win, and then there’d be talk.'],
    'Fitz': ['She slept well. I didn’t. I’ve read her the results of every show since I was a boy. All second.', 'Nineteen times second! It isn’t losing. It’s being beaten by a different person every year.'],
    'Dov': 'I’ve put a marrow in for Saturday. It’s got one careful owner. And a cork. A card. It’s got a card.',
    'Wren': 'My marrow’s ENORMOUS! I’ve been talking to it! I’ve been SHOUTING at it! They LIKE it!',
    'Kit': 'I’ve grown a marrow. In a chip bucket. It’s actually quite good. I’m not nervous. Who said nervous?',
    'Sunita': 'I’ve been feeding mine up, love. He’s on two breakfasts.',
    'Len': 'I’ve got a marrow going in. It’s come up on the tram. It had a window seat.',
    'Mrs Lall': 'I have entered a marrow. It is a very upright marrow. I should not like anybody to lean on it.',
    'Pat': 'I’m only entering because it was there. I tripped over it. I hear that’s how you know.',
    'Noor': 'I’ve read the rules of the show. There are two pages about string, and somebody has eaten a corner.',
    'Bex': 'I’m bringing Brian on Saturday, love. That’s the marrow. We’ve got quite close.',
  },
  during: {
    'Joyce': 'Take your time. They’re marrows. Nobody’s ever been rushed by a marrow.',
    'Fitz': ['I am not looking. Tell me when. Don’t tell me. Is she sitting up straight?', 'Mind her end! No, the other end. No, that’s Pat’s.'],
    'Dov': 'Have a good look. Not that good. That’s a good look, that. That’ll do.',
    'Wren': 'Do mine NOW! No, do mine LAST! Do mine now AND last!',
    'Kit': 'I’m just standing here normally. This is how I basically always stand.',
    'Sunita': 'I can’t watch, love. I’ve got my apron over my head. Is it him? Has he fallen off?',
    'Len': 'That’s a long table, that is. You could run a tram down it, if you moved the marrows.',
    'Mrs Lall': 'I am perfectly calm. This is my third fan.',
    'Pat': 'I’m not nervous. I’m only holding this letter upside down because I like it that way.',
    'Noor': 'I’m stood here to see that nobody uses string. A man looked at some. I’ve spoken to him.',
    'Bex': 'Go easy on Brian. He’s never been anywhere. It’s a big day for him.',
  },
  after: {
    'Dov': 'Good clean show. Mostly clean. I’ve got a marrow for sale, if you know of anybody with a door.',
    'Wren': 'I’m going to start next year’s TODAY! I’ve put it in my POCKET!',
    'Kit': 'I shook hands with a marrow. I actually did. It was just there, and my hand was out.',
    'Sunita': 'There’s soup, love. It’s marrow. There’s a lot of it. There’s going to be a lot of it till March.',
    'Len': 'That’s it till next year, then. I’ll take mine home the long way. Show it the sea.',
    'Mrs Lall': 'I have been photographed with a vegetable. I should like four copies.',
    'Bex': 'Brian’s had a lovely time. He’s going in a pie. Don’t tell him. I’ve told him it’s a holiday.',
    'Fitz': 'We shall go home by the back path, she and I, slowly, so that people can see.',
    'Joyce': 'It smells of September, doesn’t it? That’s partly the soup.',
    'Pat': 'I’ve had three bowls of that soup. I hear there’s a fourth.',
    'Noor': 'I’ve put the string in a drawer, and signed across the drawer.',
  },
  nextDay: {
    Fitz: 'She has her rosette on her pillow. I have a chair. We’re both very happy.',
    Sunita: 'It’s marrow cake today, love. And marrow scones. And I’ve done a marrow coffee, but don’t.',
    Kit: 'We did marrow and chips last night. Basically chips. We put the marrow near it.',
    Len: 'There’s been a marrow on the tram since yesterday. It’s got off at the harbour twice.',
    Bex: 'I made the pie, and nobody could cut it. So Brian’s in the garden. He’s got a hat.',
  },
  missed: {
    Fitz: 'You weren’t at the show! No matter! I was second! It’s exactly as if you’d been there!',
    Joyce: 'We did the show with string, without you. Everybody came first but Fitz. It took some doing.',
    Pat: 'You weren’t at the marrows. I hear it was string. I hear it stretched.',
    Sunita: 'We missed you up at the marrows, love. There’s soup. There’s soup for you till Easter.',
    Noor: 'There was no judge on Saturday. There was string. I’ve had to have a sit down about it.',
  },
  prints: {
    'long-jaws': { carry: 'the long jaws', about: 'Long jaws to go on your callipers, for the Marrow Show on Saturday. A marrow’s wider than you’d think.' },
  },
  first: thatPopped,
  also: marrowLines,
}
