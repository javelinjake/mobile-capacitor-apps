import type { BigDayWords } from './types'
import { tell, voice } from '../say'
import { bonfireShow } from './bonfire-night-show'
import { bonfireWishes } from './bonfire-night-wishes'

const noor = voice('Noor')
const fitz = voice('Fitz')
const kit = voice('Kit')

/** November. Ten fireworks, in whatever order you say, and then the dark. */
export const bonfireNight: BigDayWords = {
  news: {
    Noor: [
      'Fireworks are permitted, on Friday, at the harbour, from six. There are ten. I’ve signed for each of them.',
      'There’s a guy, for the bonfire, with no hat on. You could print him one. There isn’t a form. I looked.',
    ],
    Bex: [
      'Bonfire Night on Friday, love. The harbour, from six. Somebody has to say what order they go up in. It’s you.',
      'And the guy’s got no hat. You could print him one. It won’t get burned. If it’s any good, it never does.',
    ],
    Dov: [
      'Friday, six o’clock, down on the quay. Ten fireworks. I got them in at cost. I’ve had to sit down since.',
      'They’ve made a guy, and he’s bald. You could print him a hat. I’ve got hats. I’d only have to charge him.',
    ],
    Len: [
      'Fireworks on Friday, down the harbour, from six. That’s the one night nobody minds the tram stopping.',
      'Guy could do with a hat, if you’re printing. Last year they put a colander on him. He looked like a diver.',
    ],
    Pat: [
      'It’s Bonfire Night on Friday, six o’clock, at the harbour. I’m not supposed to know what’s in the box.',
      'The guy’s stuffed with my catalogues. Nobody’s made him a hat yet. You’d need a printer for that. Just saying.',
    ],
  },
  morning: 'It’s Bonfire Night, down at the harbour, from six. There’s a smell of matches, and nobody’s struck one.',
  morningAfterTheLight: 'It’s Bonfire Night tonight instead, at the harbour, from six. Last night everybody was looking at the light.',
  starts: 'Choose the order',
  next: 'It’s Bonfire Night, down at the harbour',
  asks: [
    noor('Ten fireworks, ten tubes of sand, and you’re to say what goes where. It has to be somebody. It’s you.'),
    noor('Five people have put in a request. They’re only requests. There’s always a way to please everybody, though.'),
  ],
  brought: [tell('You put the hat you printed on the guy. He looks, all at once, like somebody who used to be in charge.')],
  lent: [
    fitz('The poor fellow’s bareheaded. Here. He may borrow mine, until it gets warm.'),
    tell('Fitz’s hat goes on the guy. Fitz, without it, turns out to have a very small tomato plant.'),
  ],
  things: {
    rack: {
      label: 'Look at the fireworks',
      before: 'Ten tubes, up to their necks in sand, with a number on each. The box is shut, and Noor’s sitting on it.',
      after: 'Ten tubes of warm sand. There’s still a bit of smoke in number four. It doesn’t want to go home either.',
    },
    guy: {
      label: 'Look at the guy',
      before: 'Old overalls, stuffed with Pat’s catalogues. If you squeeze his arm, it’s mostly garden furniture.',
      after: 'There’s only a wheelbarrow, and one glove. Next to it somebody’s left a small sign that says “Thank you”.',
    },
  },
  ends: {
    everybody: {
      inShort: 'All five of them got just what they’d asked for.',
      says: [
        tell('Five people asked for five different things, and every one of them got it. They’ve all gone rather quiet.'),
        noor('I’ve filled in the report. Where it says “Incidents” I’ve put “Lovely”. There wasn’t a box for it.'),
      ],
      after: {
        Noor: ['Ten up, ten down, and five requests out of five. I’m going to have it framed.', 'I said there was always a way. I didn’t say I’d found it. I tried until one in the morning, with matchsticks.'],
        Joyce: 'You asked everybody, dear, and then you listened. It’s surprising how few people do the second bit.',
        Dov: 'Whoever put that order together, I’d pay money to. I wouldn’t. But I’d think about it.',
        Arthur: 'That was the finest sequence of departures I’ve ever had the honour of shouting.',
      },
      nextDay: {
        Noor: 'The harbour office has received nine letters of thanks. One of them’s in crayon. One of them’s mine.',
        Bex: 'I’ve had five people in this morning, and every one of them says it was done specially for them.',
        Len: 'That’s how you run a timetable. Everybody thinks it’s theirs.',
      },
      lastYear: {
        Noor: 'Last year you pleased everybody. It’s never been done before. I’ve told them all not to expect it.',
        Pat: 'They’re still talking about your fireworks. I should know. I’m most of them.',
        Mags: 'Last year’s! The ORDER of it! I’ve been in NAVIES that couldn’t line things up like that!',
      },
    },
    most: {
      inShort: 'Most of them got what they’d asked for, and all of them got wet.',
      says: [
        tell('Most of them got what they’d asked for. The rest have decided that they’d asked for what they got.'),
        noor('A very good night. There was one wave. It was off the end of the quay. I’ve written to it.'),
      ],
      after: {
        Noor: ['Ten up, ten down, and only one hat on fire, very briefly. It was mine. It’s a harder hat than it looks.', 'You can’t please everybody. You can, I’ve checked the sums. But you were ever so close.'],
        Joyce: 'It all went up, and it all came down, dear, and everybody said “ooh”. That’s the whole of the job.',
        Fitz: 'A capital evening. The marrow heard every one. She has asked me to describe them to her.',
      },
      nextDay: {
        Noor: 'The report’s done. It’s three pages, and two of them are drawings.',
        Bex: 'Everybody’s come in smelling of smoke this morning. It’s like running a shop for kippers.',
        Wren: 'I did a drawing of all of them in a row. I ran out of black. The last one goes off in the daytime.',
      },
      lastYear: {
        Noor: 'You very nearly pleased everybody, last year. I’ve kept the matchsticks out, in case it’s this year.',
        Bex: 'It was lovely last year, love. Bring a hood, though. There was that wave.',
      },
    },
    few: {
      inShort: 'Hardly anybody got what they’d asked for, and everybody loved it.',
      says: [
        tell('Hardly anybody got what they’d asked for. They’ve all been far too busy pointing to notice.'),
        noor('In my report I’ve put “spontaneous”. I had to look it up. I’ve underlined it. I think I like it.'),
      ],
      after: {
        Noor: ['I usually know what’s coming next. It was very bad for me. I’d like to do it again.', 'I looked at my list, and I looked at the sky, and after number two I put the list in the bonfire.'],
        Kit: 'I didn’t know what was going to happen, at any point, at all. So that’s basically my favourite ever.',
        Mags: 'What came AFTER what? No idea! Couldn’t TELL you! It was MARVELLOUS! It was like WEATHER!',
        Arthur: 'I announced ten fireworks, and I was wrong nine times. I’ve never had such a warm round of applause.',
      },
      nextDay: {
        Noor: 'I woke up, and I’d no idea what I’d be doing at half past nine. I sat with that. It was quite nice.',
        Pat: 'Everybody I’ve seen has told me a different order. I’ve got four last ones. I’m keeping all of them.',
        Dov: 'People are asking me for the same again. I can’t do it. Nobody could do that twice.',
      },
      lastYear: {
        Noor: 'Last year I was surprised ten times in ten minutes. I’ve bought a softer clipboard.',
        Kit: 'Are you going to do it like last year? With no plan? I still think about it. It was like jazz, with bangs.',
      },
    },
    left: {
      inShort: 'You went off, and Kit did the rest with his eyes shut.',
      says: [tell('Behind you something goes up, and then something else does, and about thirty people say “ooh”.')],
      after: {
        Noor: 'Kit took over. He did it with his eyes shut. He said it was art. I’ve had to put “art” on the form.',
        Kit: 'I did it for you. I didn’t look. I just put them in and hoped. So that’s basically how I do everything.',
      },
      nextDay: {
        Noor: 'I’ve put you down as “present, and then elsewhere”. It’s a real box. I’ve just added it.',
        Bex: 'Did you see any of it from up the road, love? You’d have had a good view. You’d have had my view.',
      },
      lastYear: {
        Kit: 'If you have to go again this year, that’s fine. I’ve been practising. With my eyes shut. On chips.',
      },
    },
  },
  left: [kit('You’re off? No, that’s OK. I’ll do it. I’ll shut my eyes. That way it’s nobody’s fault.')],
  before: {
    'Noor': ['There’ll be a rope to stand behind on Friday. I haven’t got a rope. I’ve got a very clear idea of one.', 'I’ve read the box from end to end. It says “stand well back” eleven times. I find that very soothing.'],
    'Kit': 'I’m doing chips on Friday. And toffee apples. I’ve basically invented a chip apple. Don’t ask. Ask on Friday.',
    'Mags': 'Fireworks on Friday! We used to have those on the boat! They were called FLARES! It was less relaxing!',
    'Dov': 'I got the fireworks in for Friday. The whistler came free. Nobody wants it. I’ve got quite attached to it.',
    'Wren': 'I’m allowed to stay up for five fireworks on Friday. FIVE. I asked for ten, and I said please for eleven.',
    'Marta': 'Friday’s the one night of the year she asks to go to bed. She thinks it’ll come sooner if she’s asleep.',
    'Fitz': 'I shall tell the marrow about Friday beforehand. One should never spring a rocket on a vegetable.',
    'Joyce': 'The bees will have gone in by Friday, dear. I’ll knock on the hive and tell them it’s only Noor.',
    'Dev': 'Friday’s going to be bright. I’m a night person. I’m bringing sunglasses. I’m not joking. I’ve got them out.',
    'Bex': 'I’ve been collecting for the bonfire, love. I’ve got two chairs and a door. I hope nobody’s missing a door.',
    'Mrs Lall': 'I shall come on Friday, and stand near the front. I like a bang. One is not supposed to say so, at my age.',
    'Len': 'I’ve asked the tram to go quietly on Friday. She doesn’t hold with bangs. She’s got her own.',
    'Pat': 'I’ve given the bonfire all my old catalogues. Forty years of them. It’s going to be a very well-dressed fire.',
    'Arthur': 'I shall be announcing the fireworks on Friday. They leave from quay one. All of them go up.',
    'Tomasz': 'Six o’clock on Friday! I’m setting off now. It’s a fifteen-minute walk. I know what I’m like.',
    'Sunita': 'I’m doing parkin for Friday, love. It’s gingerbread that’s been told it can stay up late.',
    'Ines': 'Everywhere I’ve been, somebody lets off fireworks. I’ve never once known the person in charge of them.',
    'Olwen': 'You’ll see it from the pier on Friday! You’ll see it from DENMARK! The organ’s learning a bang!',
    'Mr Cole': 'I’ll come on Friday. I shall stand at the back, in the dark, in black. If I’m stepped on, I’m stepped on.',
    'Merrin': 'I’m stopping late tonight. Noor says there’s a rope to stand behind. I’ve brought one, in case.',
    'Ida': 'Friday’ll be noisy. I’ve the best seat in the village, mind. They come up to me, and stop, and have a look.',
  },
  during: {
    'Noor': 'Nothing goes up until you’ve said what order. I’ve a match, and a spare match, and I’ve labelled both.',
    'Kit': 'So it’s an apple, in batter. I know. I know. But then you put vinegar on it. No, come back.',
    'Mags': 'I can smell it from here! That’s GUNPOWDER! That or Kit’s APPLES!',
    'Dov': 'That’s ten fireworks, that box. You know what’s in that box? My whole October. No, go on. Light them.',
    'Wren': 'I’ve got sparkler gloves on. I haven’t got a sparkler. Mum said one thing at a time.',
    'Marta': 'She’s had a nap, a wee, and two jumpers. We’ve got about forty minutes before something wears off.',
    'Fitz': 'He has a noble face, that guy. I’m told it’s a pillowcase. I maintain that it’s noble.',
    'Joyce': 'Mind your feet, dear, it’s dark down here. That’s rather the idea, isn’t it?',
    'Dev': 'There’s the sunglasses. I look like somebody’s bodyguard. I feel like somebody’s bodyguard. Whose, though?',
    'Bex': 'Stand by me, love. If I grab your arm, it’s only going to be ten times.',
    'Mrs Lall': 'I have chosen my spot. It’s next to the lifebelt. I shan’t need it. It’s just somewhere to put my bag.',
    'Len': 'Last tram’s gone up with its lights off. She’s round the corner with her bell in a sock.',
    'Pat': 'He’s got a whole spring range up his left sleeve, that guy. I never could shift it.',
    'Arthur': 'This is quay one. There are ten departures tonight, and all of them are for the sky. Please mind the doors.',
    'Tomasz': 'I got here before everybody, went home for my gloves, and now I’m the last one here. It’s a gift.',
    'Sunita': 'Have a bit of parkin, love. Have a bit for later. That’s later. Have another bit for now.',
    'Ines': 'I always used to watch these from the wrong side of a harbour. It’s much better with people to stand next to.',
    'Olwen': 'I’ve shut the pier! I’ve never shut the pier! But who’s going to look at an ORGAN tonight? She said GO!',
    'Mr Cole': 'I came. I’ve brought my own gloom, in a flask. It’s soup. It’s very dark soup.',
    'Merrin': 'I’ve only ever seen these from the other side. They’re about that big. I used to give them marks.',
    'Ida': 'It’s about to be very bright up here. I’ve put the big one’s lid on. I’ve kept the window for me.',
  },
  after: {
    'Marta': 'She lasted all ten. She’s asleep standing up. I’m only holding on to the hood.',
    'Wren': ['I didn’t go to bed. I saw TEN. Nobody noticed. I’m whispering so that nobody notices.', 'When I shut my eyes, they’re still going. There’s a green one. I’ve got my own ones now.'],
    'Dev': 'I had to take the sunglasses off, in the end. I was missing it. I’d sooner be dazzled.',
    'Bex': 'Look at everybody. All those faces, all looking up. I looked at them as much as I looked at the sky, love.',
    'Mrs Lall': 'I said “ooh” out loud. Twice. Kindly don’t tell the café. You may tell the café.',
    'Pat': 'Pages forty to sixty have just gone past. Garden furniture. Doesn’t it burn lovely?',
    'Tomasz': 'I saw all of it! From the beginning! So that’s what the first half’s like!',
    'Sunita': 'That’s all the parkin gone, love. And Kit’s sold one apple. He bought it. He’s being very brave about it.',
    'Ines': 'They go up in the sky, and they come up out of the water, and for a second you’re standing in the middle.',
    'Olwen': 'She answered it! The organ! Every bang, she did a PARP! You could hear her right along the planks!',
    'Mr Cole': 'It was dark. Then it was unbearably beautiful, ten times. Then it was dark. I thought it ended well.',
    'Len': 'That last one lit up the rails, all the way round the bay. I never knew they went so far. I drive on them.',
    'Mags': 'The whole SEA lit up! Fish and all! There’s a mackerel out there with a story to tell!',
    'Dov': 'Look at that. All gone. Ten of them. Worth every penny. I can’t believe I’ve said that. Did anybody hear?',
    'Fitz': 'The hat came through it very well, I thought. So few of them make it to a second Friday.',
    'Joyce': 'Stand here by the fire a minute, dear. You’ve got cold hands. I can see them from here.',
    'Arthur': 'That concludes tonight’s departures. If you’ve left anything in the sky, please contact lost property.',
    'Kit': 'Someone’s dog has had the last apple. It went off to think about it. It’s basically a review.',
    'Merrin': 'They make a noise. Nobody told me they made a noise. I’ll have to do all the marks again.',
    'Ida': 'Ten of them, up to my window, one after another. I said good evening to each one. It’s only manners.',
  },
  nextDay: {
    'Noor': 'I’ve swept the quay. I found nine sticks. There’s one stick at large. I’m not worried. I’m a bit worried.',
    'Fitz': 'She slept right through it. I sat up with her, in case. We’re both a little tired.',
    'Joyce': 'The ducks have come back out, dear. They’re pretending that it was them.',
    'Mrs Lall': 'I have had a stern letter from my ears. I’ve told them that it was worth it, and to speak up.',
    'Olwen': 'She’s still doing the PARP! I can’t make her stop! I’ve not tried very hard!',
    'Kit': 'So there’s loads of apples. In batter. I’m calling it breakfast. Don’t look at the board, I’ve wiped it.',
    'Ida': 'There was a firework stick on my roof this morning. I’ve put it in a pot. You never know.',
  },
  missed: {
    Noor: 'You weren’t at the fireworks. I’d saved you a place behind the rope. There wasn’t a rope. The place was real.',
    Bex: 'You missed Bonfire Night, love. It’s all right. They do it again. That’s the good thing about November.',
    Dov: 'You didn’t come to the fireworks. I kept you one. I let it off. It was gone midnight, and I was lonely.',
    Mags: 'You missed the BANGS! I’ll do you one now! BANG! It’s not the same, is it? It had a GREEN bit!',
  },
  prints: {
    'guys-hat': { carry: 'the guy’s hat', about: 'A top hat for the guy, for Bonfire Night. It isn’t going to be burned. It never is.' },
  },
  also: { ...bonfireWishes, ...bonfireShow },
}
