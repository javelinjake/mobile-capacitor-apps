import type { BigDayWords } from './types'
import { tell, voice } from '../say'
import { lanternPictures } from './lantern-walk-pictures'

const wren = voice('Wren')
const arthur = voice('Arthur')
const mags = voice('Mags')
const marta = voice('Marta')
const len = voice('Len')
const joyce = voice('Joyce')
const fitz = voice('Fitz')
const kit = voice('Kit')
const noor = voice('Noor')
const bex = voice('Bex')
const pat = voice('Pat')

/** October. A picture that only shows when it is lit, and everybody walking down to the sea behind it. */
export const lanternWalk: BigDayWords = {
  news: {
    Marta: [
      'It’s the Lantern Walk on Saturday, from five, up at the allotments. Wren’s in charge. She’s got a list.',
      'You put a picture in a lantern, and you can’t see it till it’s lit. Then you all walk down to the harbour.',
      'You’d want a lantern to put yours in, if you’ve a printer going spare. Four posts, a lid and a hook.',
    ],
    Bex: [
      'Lantern Walk on Saturday, love. The allotments, from five. Everybody carries a light down to the harbour.',
      'You could print yourself a lantern for it. Then wear a coat. The lantern’s for seeing by. It isn’t warm.',
    ],
    Pat: [
      'I’m saying nothing about Saturday. The allotments, from five. Bring a lantern. That’s all I’m not saying.',
      'You print the lantern beforehand, and what goes in it on the night. I’ve seen one or two. I’m saying nothing.',
    ],
    Arthur: [
      'This is an announcement. The Lantern Walk will leave the allotments on Saturday, at some point after five.',
      'Passengers are advised to print a lantern in advance. Anybody without a light will be walked into.',
    ],
    Wren: [
      'It’s the Lantern Walk on Saturday, at the allotments, at five! I’m in charge! There’s a list! I wrote it!',
      'You have to print a lantern first, with nothing in it. Then you do the inside there. I’ve got a folder.',
    ],
  },
  morning: 'It’s the Lantern Walk tonight. Up at the allotments, from five, and then down to the harbour in the dark.',
  starts: 'Make your lantern',
  next: 'The Lantern Walk’s on, up at the allotments',
  asks: [
    wren('You’re at the front. I asked everybody who should be at the front, and they all said you. It’s on the list.'),
    wren('Thin lets the light out. Thick keeps it in. That’s the whole trick. I’ve got a folder, if you get stuck.'),
  ],
  brought: [tell('You hold up the lantern you printed. It’s a very good lantern. There’s nothing in it at all.')],
  lent: [
    arthur('Attention, please. This is a guard’s lamp, and you’re borrowing it. Kindly don’t show it to a train.'),
    arthur('And then you can keep it. The railway has written it off. I’m the railway. I did it just now.'),
  ],
  things: {
    bench: {
      label: 'Look at the bench',
      before: 'A printer in a wheelbarrow, on the end of all of Fitz’s extension leads. It’s printing very thin squares.',
      after: 'The printer’s asleep under a tea towel. Somebody’s left it a biscuit.',
    },
    sticks: {
      label: 'Look at the sticks',
      before: 'A water butt with twelve sticks in it, and a hook on every one. One of them’s a rake.',
      after: 'There’s only the rake left. It’ll be next year before anybody admits to having wanted it.',
    },
    rail: {
      label: 'Look at the rail',
      before: 'A rail with hooks on, along the edge of the quay, and nothing on any of them. It’s early yet.',
      after: 'Lanterns, all along the rail, and the same ones upside down in the water. Yours is the one in the middle.',
    },
  },
  ends: {
    glowed: {
      inShort: 'Everybody could see your picture, all the way down.',
      says: [
        tell('You hang it on the middle hook. It’s in the water as well, the wrong way up, and hardly wobbling.'),
        tell('Nobody says anything for a bit. Then everybody says something, all at once.'),
        wren('I’m putting a tick. It’s a big tick. It’s gone on to the next page.'),
      ],
      after: {
        'Wren': ['You can keep it. You have to hang it outside your house. It’s the rule. I’ve just made it.', 'I’ve ticked everybody. I’ve ticked the sea. It was there before any of us, and it was on time.'],
        'Marta': 'She’s talked about nothing else since August. And then you went and made it as good as she’d said.',
        'Mags': 'I saw you come round the corner! I said, that’s a SHIP! Kit said, that’s not a ship! Lovely ship!',
        'Mrs Lall': 'One could read it from the other end of the quay. I did. It was very well drawn.',
      },
      nextDay: {
        Wren: 'I dreamed about yours. It was as big as a bus, and it could talk. It was mostly about buses.',
        Bex: 'I looked out last night, and there it was by the door, lit. I left the curtain open for it.',
        Pat: 'Six people have asked me who made that lantern. I said I couldn’t say. I said it was you.',
      },
      lastYear: {
        Wren: 'I’ve still got last year’s list. Yours has the biggest tick on it. I had to turn over.',
        Mags: 'Last year’s was the best I’ve seen come round that corner! And I’ve seen a WHALE come round it!',
        Marta: 'Wren’s been trying to do yours from last year, from memory. The fridge is covered in them.',
      },
    },
    bright: {
      inShort: 'Nobody’s ever been able to see the way so well.',
      says: [
        tell('You hang it on the middle hook. You can see the whole quay by it, and all of the people, and their shoes.'),
        tell('Every moth in the village has come down with you. They seem to be having a lovely evening too.'),
        wren('It’s not a picture of anything. But nobody fell over, and somebody always falls over. That’s a tick.'),
      ],
      after: {
        Wren: ['You can hang it outside your house. It’s the rule. The moths’ll want to know where it lives.', 'I counted thirty-one moths. I’ve put them on the list. I’ve only got first names.'],
        Marta: 'I found a glove on the way down that I lost last winter. I’ve never seen that hedge so clearly.',
        Mags: 'Thought you were a TRAIN! I got off the quay! I got back ON the quay! Very good light, that!',
        Fitz: 'A moth has sat down on my hat. I am told that it suits me, and that it isn’t the hat.',
      },
      nextDay: {
        Wren: 'There’s still a moth at ours. It’s in charge of the bathroom. Mum says it can stay till Tuesday.',
        Pat: 'I had a moth in the letterbox this morning. No stamp. I’ve let it off.',
        Bex: 'I read a whole chapter by your lantern last night, and I was in bed at the time.',
      },
      lastYear: {
        Wren: 'I’ve told the moths about Saturday. You were very popular with them, last year.',
        Marta: 'Do you remember how bright yours was? There’s a hedge I’ve felt differently about ever since.',
      },
    },
    dark: {
      inShort: 'You took everybody round the marrow twice, in the dark.',
      says: [
        tell('You hang it on the middle hook. If you put your eye right up to it, there’s a light on in there.'),
        tell('It took a while. There was the marrow, and then there was the marrow again. But everybody’s here.'),
        wren('That was the longest one we’ve ever done. I liked it when we were lost. I wasn’t scared. Dev was.'),
      ],
      after: {
        Wren: ['You can hang it outside your house. It’s the rule. It’ll be nice and dark for the owls.', 'I’ve put two ticks. One for each time round the marrow.'],
        Fitz: 'You brought eleven people past her twice. She has never felt so visited.',
        Dev: 'I’m up in the dark every night of the week, and I’ve never been that lost. It was wonderful.',
        Marta: 'I held on to a coat all the way down. It was a scarecrow’s. I’ll take it back in the morning.',
      },
      nextDay: {
        Wren: 'There’s a path round the marrow now that wasn’t there on Friday. We made that.',
        Fitz: 'She’s put on two ounces. I believe it was the attention.',
        Len: 'Missed the harbour with a tram once. In fog. Everybody still brings that up as well.',
      },
      lastYear: {
        Wren: 'Are we going round the marrow again this year? I liked that bit. I’ve put it on the list with a question mark.',
        Dev: 'I’ve brought a torch, for Saturday. It isn’t about last year. It’s partly about last year.',
      },
    },
    left: {
      inShort: 'You went off, and Wren carried yours for you.',
      says: [tell('Wren takes your stick in her other hand, and stands up very straight.')],
      after: {
        Wren: 'I carried yours. I had one in each hand, so I was the front and the next one back.',
        Marta: 'She did the whole walk with both arms out. She slept like a plank.',
      },
      nextDay: {
        Wren: 'I took yours home for you. It’s only right. It didn’t weigh anything. It was just light.',
        Bex: 'There was a small person at the door last night, with a lantern in each hand. She wouldn’t come in.',
      },
      lastYear: {
        Wren: 'You can carry your own this year, if you want. I don’t mind doing both. I’ve been doing exercises.',
      },
    },
  },
  left: [wren('Are you going? It’s all right. I’ll hold yours. I’m allowed to hold two.')],
  before: {
    'Wren': ['I’ve got a list for Saturday, and a pencil on a string, so that the pencil can’t leave.', 'I’m not telling anybody what’s on mine. It’s an animal. That’s all you’re getting. It’s got eyes.'],
    'Marta': 'She’s made a list of who’s coming on Saturday. She’s given me a number. I’m four.',
    'Fitz': 'I shall be carrying a portrait on Saturday. I needn’t tell you of whom.',
    'Joyce': 'I’ve told the bees about Saturday. They don’t go out after dark, but it’s nice to be asked.',
    'Dev': 'Everybody’s going to be up in the dark with me on Saturday. I’ve been looking forward to it all year.',
    'Bex': 'I’m doing gloves for Saturday. I don’t mean making them. I mean standing at the gate, asking who’s got some.',
    'Mrs Lall': 'I shall walk on Saturday, all the way down. I shall be holding a stick, and nobody need know why.',
    'Len': 'I’ll be walking, Saturday. It’s a tram route. I’ve never seen it from the outside.',
    'Pat': 'I know what’s on everybody’s lantern for Saturday. I’m not saying. It’s killing me.',
    'Arthur': 'Please have your lanterns ready for inspection on Saturday. I shan’t be inspecting them. I’d just like a look.',
    'Tomasz': 'Five o’clock on Saturday. I’ve written it on my hand, and on my other hand I’ve written “four”.',
    'Mags': 'I’m the harbour end, Saturday! You can’t walk TO somewhere if there’s nobody AT it!',
    'Kit': 'I’m doing chips for the end of the walk. In cones. You’ll have one hand full. I’ve basically thought of that.',
    'Noor': 'Lanterns are permitted on the quay on Saturday. I’ve put up a rail with hooks. It isn’t a rule. It’s a hook.',
  },
  during: {
    'Wren': 'You’re not on the list yet. You are, but there’s no tick. You have to make one first.',
    'Marta': 'It’s the first thing she’s ever been in charge of. She was up at five, sharpening the pencil.',
    'Fitz': 'It is a likeness. I took the callipers to it. She sat very well.',
    'Joyce': 'You can’t get it wrong, dear. It’s only a window with a mind of its own.',
    'Dev': 'Good evening. It’s evening for everybody, for once. I hardly know what to do with my hands. Hold a stick.',
    'Bex': 'Have you got gloves? Has that man got gloves? I’ll be back in a minute.',
    'Mrs Lall': 'I have not carried a lantern since I was seven. It was heavier. I was not, of course, as strong.',
    'Len': 'It’s a tram, mine. Number one. If you hold it still, it’s on time.',
    'Pat': 'I guessed all but one of them. I’d worked out Tomasz’s, and then it turned out he’d only done half.',
    'Arthur': 'The Lantern Walk is ready to depart. It will depart when everybody has found their other glove.',
    'Tomasz': 'I’m here! It prints from the bottom, and I got there late, so I’ve got the bottom. It’s a good bottom!',
    'Mags': 'You’re the wrong way round! You start up THERE! This is the END! It’s nice, though, isn’t it?',
    'Kit': 'Chips are for after. I’m only keeping them company. Don’t look at me like that, I had one.',
    'Noor': 'There are twelve hooks. I’ve tested every one of them with a kettle.',
  },
  after: {
    'Joyce': ['Look at them all in the water, dear. It’s twice as many people as came.', 'I was a bit out of puff by the post office, and somebody took my arm. I don’t think they noticed they had.'],
    'Fitz': 'She’s never been to the sea. I’m holding her up so that she can look at it.',
    'Dev': 'I walk down here every night, you know. It’s usually just me and a bollard.',
    'Bex': 'There’s a light on every hook, and a hat on every head. That’s me done. I’m going to have a chip.',
    'Mrs Lall': 'I walked all of it. I believe I skipped a little, by the shop. It was downhill.',
    'Len': 'So that’s what it looks like. It’s a good route, that. Whoever laid that out knew what they were doing.',
    'Pat': 'Look up at the dome. There’s one in her window. She’ll say it’s a lamp. I’m saying nothing.',
    'Arthur': 'The Lantern Walk has arrived. All of it. We’d like to apologise for that. We’re not used to it.',
    'Tomasz': 'I started last, and I got here last! On time! For last!',
    'Marta': 'I came for a summer. And it’s October, and I’m holding a stick with a house on it.',
    'Mags': 'Every year I say I won’t cry! Every year there’s a WIND! It’s the wind!',
    'Kit': 'Chips in a cone. One hand. Go on, you’ve walked a mile. It’s not a mile. Go on anyway.',
    'Noor': 'Twelve hooks, and twelve lanterns. I’ve never had a sum come out that nicely.',
  },
  nextDay: {
    'Marta': 'She’s asleep on the settee with the list in her hand. I’m on it twice. I’m “Mum” and I’m “four”.',
    'Joyce': 'The clocks went back in the night. I’ve told the bees. They’d already done it.',
    'Mrs Lall': 'My knees have written to me this morning, in the strongest terms. I have not replied.',
    'Mags': 'Quay’s very dark this morning! I know it’s morning! It’s still darker than LAST NIGHT!',
    'Kit': 'I’ve got sixty cones left over. If you fold them flat, they’re just paper. So that’s good, basically.',
  },
  missed: {
    Wren: 'We did the Lantern Walk. I’ve kept your space on the list. It’s the same list next year. It’s laminated.',
    Marta: 'You missed the walk. She put a tick next to you anyway. She says you’d have come if you’d known.',
    Bex: 'That was the Lantern Walk, love. There was a gap at the front, and we all walked behind it very nicely.',
    Mags: 'You missed the lanterns! Come down after dark! They’ve gone, but I’ll DESCRIBE them!',
  },
  prints: {
    'lantern-frame': { carry: 'a lantern', about: 'Four posts, a lid and a hook, for the Lantern Walk on Saturday. The picture goes in on the night.' },
  },
  also: {
    ...lanternPictures,
    // What is said on the way. One of each is picked for the year.
    setOff: [
      wren('Nobody’s allowed in front of the front. That’s you. If you stop, everybody has to stop. Don’t stop.'),
      arthur('The Lantern Walk is now departing. Please mind the gap between the marrow and the path.'),
      fitz('Quietly past the marrow, if you would. She’s only just gone off.'),
    ],
    roundAgain: [
      fitz('I don’t wish to alarm anybody, but we have passed this marrow before. I’d know her anywhere.'),
    ],
    moths: [
      marta('There’s a moth on you. There’s another one. Don’t look round. I think you’re their queen.'),
    ],
    street: [
      len('Look at that. Tram’s turned its lights down, to let us by. I never taught it that.'),
      bex('Every curtain on the street’s open, and there’s a face in all of them. Wave. Go on. Wave at them.'),
      joyce('Somebody’s humming, near the back. It’s going along the line. It’ll get to you in a minute.'),
      pat('There’s a cat walking with us. It’s not on the list. It’s in front of the front. Don’t tell Wren.'),
    ],
    harbour: [
      mags('HERE THEY COME! Kit! KIT! Get the chips! It’s like a train, only with FACES!'),
      kit('You can see you all from right over here. It’s like somebody spilled some stars and they’re basically queuing.'),
      noor('Mind the edge. I usually say it to one person at a time. Mind the edge, everybody.'),
    ],
    quay: [
      marta('She’s not said anything for two whole minutes. I didn’t know she could. Nobody move.'),
      joyce('Hold them up, everybody. That’s it, dear. Now look down.'),
      len('There’s one in the window up at the dome, look. That’s Ida. That’s her walking with us.'),
    ],
  },
}
