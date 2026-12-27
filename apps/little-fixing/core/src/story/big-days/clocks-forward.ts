import type { Save } from '../../rules/types'
import type { Line } from '../types'
import type { ClockWords } from './clocks-forward-game'
import type { BigDayWords } from './types'
import { asItStands, listTurnsUp } from '../../games/clocks-forward'
import { tell, voice } from '../say'
import { LIST_WAS, listWords, stillOut, villageClocks } from './clocks-forward-game'

const arthur = voice('Arthur')

/** Whose each of them is, and what they have to say when nobody got to it. */
const theirs: NonNullable<BigDayWords['theirs']> = {
  'Bex': { thing: 'kitchen', left: 'Me and the cooker have agreed not to talk about it, love. I’ve put the kettle on. It’s some time or other.' },
  'Pat': { thing: 'post-office', left: 'So mine’s an hour slow, and ten minutes fast. I’ve added it up four times. It’s a whole new sort of wrong.' },
  'Sunita': { thing: 'cafe', left: 'She’s stopping out, love, until October. She’s had a bit of sponge, and picked herself a table.' },
  'Dev': { thing: 'flats', left: 'All four of them are letting me sleep in. Nobody’s ever done anything so kind for me. Night.' },
  'Joyce': { thing: 'allotments', left: 'It’s got the hump, and a robin on it, and it’s still an hour behind. I should leave it, dear. It’s happy.' },
  'Tomasz': { thing: 'works', left: 'Somebody put my clock ON! To be HELPFUL! So now I’m EARLY! I’m not telling them! I LOVE it!' },
  'Mr Cole': { thing: 'arcade', left: 'Still going the wrong way, and now by an hour more. I find that I’m rather proud of it. Marvellous.' },
  'Noor': { thing: 'harbour', left: 'I’ve only half of the form filled in, for the tide clock. The sea’s got the other half. It’s in no hurry.' },
  'Mags': { thing: 'harbour', left: 'Nobody did the tide clock! And the tide came in ANYWAY! I’ve never been so PROUD of it!' },
  'Cyril': { thing: 'much-rattling', left: 'I did the last three myself. She knew that it was only me, and she went on all the same. She’s very good.' },
}

/** Everybody comes out when it is all nine, and the list turns up however many it is. */
const theListTurnsUp = (save: Save): Line[] => [...asItStands(save).went === 'nine' ? [listWords.found] : [], LIST_WAS[listTurnsUp(save)]!].map(tell)

/** March. Nine clocks, and a list of them, which Arthur had in his hand a minute ago. Really it is a walk round the whole village. */
export const clocksForward: BigDayWords = {
  news: {
    Arthur: [
      'Attention please. The clocks go forward on Sunday, all day, all over the village. There are nine.',
      'There’s a list. I had it this morning. If you see a clock on Sunday, it’s probably one of them.',
      'You’ll want a key, for the winding. I’ve only the one, and I’m quite attached to it. It’s on a string.',
    ],
    Pat: [
      'The clocks go forward on Sunday. All nine. Arthur’s got the list. I’m saying nothing about the list.',
      'Print yourself a winding key, if you’re going round them. Arthur’s has been in Arthur’s mouth.',
    ],
    Wren: [
      'On SUNDAY you’re allowed to touch all the clocks. All of them. It’s the only day. I’ve been waiting.',
      'You need a winding key. You can print one. I wanted one with a horse on, but Dev says it’s got to turn.',
    ],
    Bex: [
      'It’s clocks forward on Sunday, love. You go round and put them all on. It’s a lovely walk, whatever the time.',
      'Print yourself a key for the winding. Something with a big handle. It’ll be parky first thing.',
    ],
    Len: [
      'Clocks go on, Sunday. Nine of them. Any time from seven. Seven that was six, that is.',
      'Key’s worth printing. Good big wings on it. You’ll be all day, with a small one.',
    ],
  },
  morning: 'The clocks go forward today. There are nine to put on, all over the village, and the cooker says it’s early.',
  starts: 'Put the clock on',
  next: 'Clocks to put on, all over the village',
  nextDownTheLine: 'One more clock to put on, down the line',
  asks: [
    arthur('Attention please. There are nine clocks to go on by an hour. I did have a list. I’ve still got the pencil.'),
    arthur('So just walk round, and look at everything. If it’s a clock, you’ll know. They look a bit guilty.'),
  ],
  brought: [arthur('You’ve made a key! Attention please, everybody. Somebody has made a key. Thank you. That is all.')],
  lent: [arthur('You’ll want the winding key. Have mine. It’s been round my neck since October. It’s quite warm.')],
  things: Object.fromEntries((Object.entries(villageClocks) as [keyof typeof villageClocks, ClockWords][]).map(([id, { name }]) => [id, {
    label: 'Look at the clock',
    before: `${name}. There’s a label on it, in Arthur’s writing. It says “THIS IS ONE”.`,
    after: 'It’s an hour on, and it looks pleased about it. Arthur’s label says “THANK YOU”.',
    ...id !== 'much-rattling' && { stays: stillOut[id] },
  }])),
  ends: {
    nine: {
      inShort: 'Every clock there is, by bedtime.',
      says: [
        arthur('Attention please. It is now now. It’s now everywhere. Thank you all for waiting.'),
        tell('It’ll be light until after tea tonight. People keep coming out to look at where it’s going to be.'),
      ],
      after: {
        'Arthur': 'All nine. I’ve just stood here and listened. You can’t hear a single one of them being wrong.',
        'Mrs Lall': 'I have checked from the window, with the glasses. Every one that I can see is correct. I had a sherry.',
        'Len': 'Nine out of nine. I’ve put my watch right by you. I’ve not done that since the trams were green.',
      },
      nextDay: {
        Arthur: 'Attention please. The next train is on time. So is everything. I hardly know what to do with my face.',
        Bex: 'It was still light when we’d washed up, love. I went and stood in it. I had the tea towel with me.',
      },
      lastYear: {
        Arthur: 'You did every one of them, last year. I’ve written the list out twice this time. I’ve lost both of them.',
        Pat: 'All nine, last year. And mine still ten minutes fast. There’s not many could be trusted with that.',
      },
    },
    most: {
      inShort: 'Most of them, and the rest will be right in October.',
      says: [
        arthur('Attention please. It is now now, nearly everywhere. Where it isn’t, please allow an hour for your journey.'),
        tell('Somebody’s chalked it up by the tram stop: which ones are right, and which ones to be patient with.'),
      ],
      after: {
        Arthur: 'That’s most of them, and most is a lot. I couldn’t have told you which most, without the list.',
        Kit: 'So if I go to one of the ones you missed, I’m basically an hour younger. I’m going to look into that.',
      },
      nextDay: {
        Arthur: 'I’ve found one that you missed. I had a nice sit down next to it. It was yesterday there, for a bit.',
        Marta: 'One of them’s still an hour out. I went and stood by it, on purpose. I got a whole coffee in.',
      },
      lastYear: {
        Arthur: 'You did most of them, last year. The others were right again by October. They’re very forgiving, clocks.',
        Wren: 'I know which ones you missed last year. I’ve made MY own list. I’ll swap it you for a biscuit.',
      },
    },
    some: {
      inShort: 'Some of them. It’s been two times at once ever since.',
      says: [
        arthur('Attention please. It is now now in places. Passengers are advised to stay where it’s the time they like.'),
        tell('There’s going to be an hour’s difference between one end of the street and the other. People are excited.'),
      ],
      after: {
        'Arthur': 'It’s two times at once. The railway had that for years. They called it the timetable.',
        'Mr Cole': 'I came out for a walk, and it was earlier when I got there. I’m going again after lunch. Marvellous.',
      },
      nextDay: {
        Arthur: 'A passenger asked me the time. I said, which way are you walking? They were delighted.',
        Tomasz: 'I left one end of the street and got to the other end BEFORE! That’s a record! It’s MINE!',
      },
      lastYear: {
        Arthur: 'We had two times at once, last year. We got quite used to it. Some people had two breakfasts.',
        Sunita: 'I did very well out of last year, love. It was somebody’s elevenses for two hours, right up to October.',
      },
    },
    few: {
      inShort: 'One or two, which is a start. The rest are waiting for October.',
      says: [
        arthur('Attention please. We have now started to go forward. Some of the clocks are still thinking about it.'),
        tell('Arthur puts a tick on the back of his hand, in pencil, with a great deal of care.'),
      ],
      after: {
        Arthur: 'It’s how it starts, one clock. It used to be how it finished as well, when I did it on my own.',
        Fitz: 'I’d leave them. They’ll be right again in October. It’s the longest anybody’s ever let me put a job off.',
      },
      nextDay: {
        Arthur: 'Nearly everything’s an hour out. We’ve all agreed not to mention it. It’s brought us together.',
        Dev: 'Everybody’s an hour out, and nobody knows what time it is. It’s like the whole village is on nights.',
      },
      lastYear: {
        Arthur: 'You did a clock or two, last year. I’ve told people about it. I made it sound like more.',
        Joyce: 'Most of them never went on, last year. The bees were the only ones who knew when lunch was.',
      },
    },
  },
  left: [arthur('Attention please. That will do nicely. Thank you.')],
  before: {
    'Arthur': 'Attention please. On Sunday, one o’clock will be two o’clock. We’d like to apologise to one o’clock.',
    'Bex': 'We lose an hour on Sunday, love. I always think that it’ll be down the back of the settee.',
    'Pat': 'Nobody touches my clock without me in the room. Ten minutes fast, it is. It’s the only thing I’m strict on.',
    'Sunita': 'The cuckoo comes out on Sunday, love. She’s not been out since October. She’ll have a lot to say.',
    'Dev': 'There’s an hour less on Sunday. I’ve been saving up. I slept for an extra one, so as to have it ready.',
    'Wren': 'Where does the hour GO? I’ve asked Arthur, and Len, and Mrs Lall. They all went quiet. It’s suspicious.',
    'Marta': 'There’s an hour less, on Sunday. I’d only have spent it looking for a shoe.',
    'Mrs Lall': 'One does not lose an hour. One lends it. I have kept a note of every one, and I expect them back.',
    'Joyce': 'I’ve not told the bees about Sunday. I’ll mention it afterwards. They don’t like to be worried.',
    'Fitz': 'The marrow keeps her own time. I told her it was Sunday, and she said it’s August. She’s fond of August.',
    'Noor': 'It’s a loan, strictly, the hour. I’ve done the paperwork. I’m only waiting for the sea to sign its half.',
    'Mags': 'I get up with the TIDE! It’s never once put itself on an hour! It just comes in LATE, and nobody minds!',
    'Kit': 'An hour less is basically good. You get to lunch sooner. Nobody ever mentions that.',
    'Mr Cole': 'Mine gets further from everybody else’s all the time. I like to think it’s going back for something.',
    'Tomasz': 'On Sunday I’m going to be RIGHT! I’ve worked it out! I only have to not do anything!',
    'Len': 'On Sunday the quarter past seven goes at quarter past eight. It’s still the quarter past seven, that is.',
    'Cyril': 'Eighty-eight turns, and an hour over, for the spring. It’s only the once a year. I put a tie on for it.',
  },
  during: {
    'Arthur': 'Attention please. There’s one that clatters. And one’s in with the plates. That’s all I’ve got so far.',
    'Bex': 'It’s the cooker you want, love. I’ve left you a note. I wrote it out myself, and I’ve never got it to work.',
    'Pat': 'It’s ten minutes fast, mind. If it’s ever right, I’ll know. And so will the post.',
    'Sunita': 'Be patient with her, love. She only gets out twice a year, and she’s forgotten how it goes.',
    'Dev': 'Shh. They’re asleep. All four of them. Don’t let the loud one hear you. Night.',
    'Wren': 'I’ve counted, and it’s nine, or it’s ten. Ten’s got a man with a hat, and it’s down the railway.',
    'Marta': 'There’s one on the cooker at yours. There’s always one on a cooker. Nobody’s ever known what the pan does.',
    'Mrs Lall': 'I put mine on last night, at two, in my good dressing gown. That is how it is done.',
    'Joyce': 'It’s the sundial that you’ll be after. It doesn’t hold with it. Read what’s on it, and be nice.',
    'Fitz': 'That sundial’s never taken to me. I told it the time once, that was all. I was only being friendly.',
    'Noor': 'It’s the tide clock, and it won’t be hurried. I’ve tried. I sent it a letter.',
    'Mags': 'You stand THERE, and you WAIT! I’ve brought a flask! It’s the best thing you’ll do all day!',
    'Kit': 'I’ve been stood here for basically an hour. Or two. He says that it depends which way you’re facing.',
    'Mr Cole': 'It’s out, it’s facing the room, and it’s going the wrong way. I’ve told it that you’re coming. Ghastly.',
    'Tomasz': 'Look at it! Go on! It’s RIGHT! It’s the only one in the village that is! I’ve been showing people!',
    'Len': 'The tram’s on time. It’s the time that isn’t. Have you seen the board at the station? It’s got a hole in it.',
    'Cyril': 'I’ve stopped at eighty-five. I’m having my sandwich. I thought somebody might like to do the last few.',
  },
  after: {
    'Arthur': 'I’m keeping the list somewhere really safe, this time. I won’t say where. I’m going to write it down.',
    'Bex': 'It’s the right time in my kitchen, love. I keep going in to look. I’ve put the kettle on, an hour ago.',
    'Pat': 'Ten minutes fast, and an hour on. I set the scales by it. I don’t know why. It made me feel better.',
    'Sunita': 'She’s back in with the plates, love, with a bit of sponge. She said one more on her way in. For luck.',
    'Dev': 'I dreamt that somebody came in and did four clocks, and didn’t wake me up. It was the best dream.',
    'Wren': 'I looked everywhere for the hour, and I found a hair clip and a pea. I think that’s what it turns into.',
    'Marta': 'They won’t be tired tonight. It’ll be bedtime, and they’ll say it isn’t. And they’ll have PROOF.',
    'Mrs Lall': 'I heard you go by a little after ten, or a little after nine. You were in very good time for both.',
    'Joyce': 'I told the bees. They said they’d known since Thursday. They only hadn’t liked to say.',
    'Fitz': 'Did you see much? I got as far as the harbour once, for a supper. There’s a lot of it, isn’t there?',
    'Noor': 'The sea’s signed. Well. It’s wet. I’m going to accept that.',
    'Mags': 'You went all ROUND it! I saw you go by up on the wall! With your KEY! You looked like a small mayor!',
    'Kit': 'I came out for five minutes, and it’s been an hour and five. That’s basically the sea air.',
    'Mr Cole': 'It’s got its face to the wall again. It’s smiling, though. You can tell from the back.',
    'Tomasz': 'I went to tell everybody I was right, and I got there late! Because they’d all gone RIGHT as well!',
    'Len': 'Everything’s an hour on. I’ve oiled the tram, for the shock.',
    'Cyril': 'It went on like butter. I had my hand on the case, and I felt it go. I’ll be thinking about that all week.',
  },
  theirs,
  nextDay: {
    'Wren': 'I’m not tired. It’s only half past seven REALLY. I’ve explained it to Mum three times.',
    'Marta': 'Wide awake, the lot of them, at nine o’clock at night, with an argument ready. I blame Arthur.',
    'Dev': 'Somebody’s moved the morning. I went out to go to bed, and it was already there.',
    'Mrs Lall': 'I have written down yesterday’s hour, with the others. October has a good deal to answer for.',
    'Joyce': 'I had my tea outside. I’d a coat on, and a blanket on the coat. But it was light, and I was out in it.',
  },
  missed: {
    Arthur: 'I went round them all myself in the end. All nine. It turns out that I knew where they were in my legs.',
    Pat: 'Arthur did the clocks. I did hold the ladder. I only said that it was ten minutes fast the once.',
    Len: 'Clocks are done. Arthur walked right round. He’d a big smile on him, and one shoe.',
    Bex: 'Arthur put the cooker on for us, love. He asked it very politely. I think he thought it was a passenger.',
  },
  prints: {
    'clock-key': { carry: 'the winding key', about: 'For the clocks, on Sunday. It’s got two good big wings on it, and it fits anything that winds.' },
  },
  first: theListTurnsUp,
  also: {
    clues: Object.values(villageClocks).map(({ clue }) => tell(clue)),
    list: Object.values(listWords).map(tell),
    listWas: LIST_WAS.map(tell),
    theirs: Object.values(theirs).map(({ left }) => tell(left)),
    stillOut: Object.values(stillOut).map(tell),
  },
}
