import type { Save } from '../../rules/types'
import type { Line } from '../types'
import type { BigDayWords } from './types'
import { fromBookmark, HEATS, regattaFor, standings } from '../../games/regatta'
import { halfDone } from '../../rules/big-day-prints'
import { tell, voice } from '../say'
import { chipsWords, regattaLines } from './regatta-race'

const mags = voice('Mags')
const kit = voice('Kit')

/** Kit, on whoever came last, once all three heats have been. When it is you, that is the whole of the ending. */
function chipsFor(save: Save): readonly Line[] {
  const { boat, sails } = fromBookmark(halfDone(save, 'regatta')?.bookmark) ?? {}
  if (!boat || sails?.length !== HEATS)
    return []
  const { who } = standings(save, regattaFor(save), boat, sails).at(-1)!
  return who === 'you' ? [] : [chipsWords[who as keyof typeof chipsWords]]
}

/** August. Six toy boats, three heats, and a cup the size of an egg cup, because it is one. */
export const regatta: BigDayWords = {
  news: {
    Mags: [
      'REGATTA! SATURDAY! Eleven o’clock! Off the long quay! Toy boats! Six of them! I’ve got the WHISTLE!',
      'Print yourself a boat! Wide one, long one, or two side by side! There’s a bucket of old ones if you don’t!',
    ],
    Wren: [
      'It’s the REGATTA on Saturday! At eleven! In the harbour! In actual SEA! I’m in it! My boat’s got a digger on!',
      'You have to print a boat. You can have a wide one, or a long one, or TWO AT ONCE. I’d have two at once.',
    ],
    Pat: [
      'It’s the Regatta on Saturday, eleven o’clock, at the harbour. I’ve had three cards about it. All from Mags.',
      'Toy boats. You print the hull. Wide, long, or two side by side. People have moved house over less.',
    ],
    Len: [
      'Regatta, Saturday. Eleven o’clock, by the quay. Toy boats. Mine’s come out as a tram.',
      'You’d want to print a hull. Wide, long, or a pair of them. Don’t ask me which. I’d only say tram.',
    ],
    Dov: [
      'Regatta on Saturday. Eleven till three, off the quay. Toy boats. It’s free. I’ve asked her twice.',
      'You’ll want a hull. Wide, long, or two together. And you just print one. I can’t compete with that.',
    ],
  },
  morning: 'It’s the Regatta today, down at the harbour, from eleven. Somebody’s been blowing a whistle since six.',
  starts: 'Get your boat ready',
  next: 'The Regatta’s on, down at the harbour',
  asks: [
    mags('There you are! Six boats! Three heats! Pick a hull, put the nut where you like, and get it WET!'),
    mags('Then watch the FLAG! Behind you, sail out! In your face, sail in! Sideways, halfway! That’s SAILING!'),
  ],
  brought: [tell('You get out the boat you printed. Mags sniffs it, raps it twice, and holds it to her ear. It’s passed.')],
  lent: [mags('No boat? There’s a BUCKET! Help yourself! They’ve all been to sea, and they’ve nearly all come BACK!')],
  things: {
    boats: {
      label: 'Look at the boats',
      before: 'Toy boats, all tied to one ring. One’s a tram, one’s a form, and one’s half a courgette.',
      after: 'Toy boats, drying off. The courgette’s been down the harbour three times today, and it looks it.',
    },
    cup: {
      label: 'Look at the cup',
      before: 'The cup. It’s the size of an egg cup, because it’s an egg cup. Nobody says so in front of it.',
      after: 'The stand for the cup. The cup’s gone home in somebody’s pocket.',
    },
    chips: {
      label: 'Look at the chips',
      before: 'A bag of chips with a ribbon on. It’s for whoever comes last. Everybody’s being very calm about it.',
      after: 'A ribbon, and a bit of salt.',
    },
  },
  ends: {
    cup: {
      inShort: 'You won the cup.',
      says: [
        mags('THE CUP! It’s YOURS! Till next August! Drink out of it! It holds nearly a MOUTHFUL!'),
        tell('It’s very small and very heavy. It’s been polished so hard that you can see the whole harbour in it.'),
        tell('You carry it home in both hands, and it goes on top of the cupboard in your room.'),
      ],
      after: {
        Mags: ['You read that water like a BOOK! I’ve never read a book! But I’ve read WATER!', 'First! FIRST! I’d have blown the whistle, but I swallowed the pea!'],
        Olwen: 'Ladies and gentlemen, the champion! Don’t wander off! I’ve got nobody else to point at!',
        Dov: 'I’d give you four quid for that cup. Five. I wouldn’t even sell it on. I’d just like to hold it.',
        Fitz: 'You have won. I have shaken the hand of the winner. I shall tell the marrow I taught you everything.',
        Kit: 'It’s basically an egg cup. I had an egg in it once, when it was mine. Best egg I’ve ever had.',
        Wren: 'You WON! Can I hold it? I’ve held it. Can I hold it AGAIN?',
      },
      nextDay: {
        Mags: 'How’s the cup? Did you give it a rub? It likes a rub! It gets lonely, being that SMALL!',
        Noor: 'The cup is signed out to you until next August. Under “Where”, I have put “on a cupboard, admired”.',
        Pat: 'I haven’t told anybody that you won. I’ve only said that somebody did, and looked at your house.',
      },
      lastYear: {
        Mags: 'You had the cup all year! Bring it back? GOOD! Now win it AGAIN! It’s got used to your ROOM!',
        Dov: 'You won, last year. So I’ve built a new boat. It’s the same boat. I’ve put the price up.',
        Wren: 'You won LAST year, so I’ve got a bigger digger. It’s a LOT bigger. It’s mostly digger.',
      },
    },
    placed: {
      inShort: 'Your boat came home somewhere in the middle.',
      says: [
        mags('Not first! Not last! That’s SEAMANSHIP! Anybody can come first! You just go FASTER!'),
        tell('You get a stamp for every heat, and somebody finds the boat a very small towel.'),
      ],
      after: {
        Mags: 'Good boat, that! Did everything but win! I’ve had ships like that! I LOVED them!',
        Fitz: 'The middle. Nobody writes songs about it. I have been second nineteen times, and I could hum you one.',
        Len: 'Middle’s good. You get a seat, in the middle.',
        Noor: 'You finished within the permitted range. I’ve underlined it. I don’t underline for everybody.',
        Kit: 'Not last, so you don’t get the chips. I’m really sorry. I mean it. They’re good today.',
      },
      nextDay: {
        Mags: 'I’ve been thinking about your boat! There’s nothing WRONG with it! It’s the sea that was slow!',
        Wren: 'We did the Regatta again at breakfast, with toast. You won! Then I ate you.',
      },
      lastYear: {
        Mags: 'Middle of the pack, last year! Lovely view, from there! This year, go and look at the FRONT!',
        Olwen: 'You gave us a lovely middle, last year! Every show needs a middle! But I do like a big finish!',
      },
    },
    chips: {
      inShort: 'You came last, and got the chips.',
      says: [
        tell('Last. By the time yours is in, the others have been dried, and put away, and thanked for coming.'),
        kit('That’s the chips, then. Last gets the chips. It’s basically the better prize. You can’t eat a cup.'),
        tell('There are loads, and they’re hot. There’s a spool at the bottom. Kit says it must have been a big one.'),
      ],
      after: {
        Mags: 'LAST! What a boat! I’ve never seen anything so happy to be OUT! Give us a chip!',
        Kit: 'Everybody’s looking at you. It’s not because you lost. It’s because you’ve got chips.',
        Dov: 'Nine years I’ve been trying to come last. I always get a gust. How did you do it?',
        Fitz: 'Nobody can be second unless somebody is last. I am in your debt. Might I have a chip?',
        Olwen: 'Last by a mile, and the whole quay on its feet! Do you know what I’d have PAID for that?',
        Wren: 'You got CHIPS? Next year I’m going to be last! I’m going to be the lastest there’s ever BEEN!',
      },
      nextDay: {
        Kit: 'You smelled of vinegar all the way up the high street. There was a sort of a parade.',
        Mags: 'I’m still thinking about that boat! It had all day, and it USED it!',
        Len: 'Last, yesterday. Nothing wrong with last. Somebody’s got to turn the lights off.',
      },
      lastYear: {
        Kit: 'You were last, last year. I’ve put a bag by. I’m not saying you will be. I’m saying it’s there.',
        Mags: 'Last year we had to go out and LOOK for you! Nobody’s had such a good trip since!',
      },
    },
  },
  left: [mags('Off already? Go on! I’ll do your sail! I’ll put it HALFWAY! I put everything halfway!')],
  before: {
    'Mags': ['Wide hull for chop! Long one for flat water! Two side by side for rollers! There! That’s all of BOATS!', 'I’ve been round the harbour for Saturday and moved a jellyfish! He’s only over there! But he’s been TOLD!'],
    'Olwen': 'I’m doing the commentary on Saturday! I’ve got the big megaphone! The little one’s for indoors!',
    'Dov': 'My boat’s called “For Sale”. That’s its name. It’s also true. I don’t see why a boat can’t do two jobs.',
    'Wren': 'I tested my boat in the bath and it went DOWN. So I put the digger at the other end. It’s fine now.',
    'Noor': 'I have entered a boat. It’s folded out of a form. The form is for permission to enter a boat.',
    'Fitz': 'I have carved a vessel from a courgette. The marrow is not to know. I told her I was fetching string.',
    'Len': 'I’ve made a boat for Saturday. It’s a tram. I started at the front, and it just carried on.',
    'Kit': 'Whoever’s last on Saturday gets a bag of chips. I’ve seen people blow on a sail the wrong way for those.',
    'Mrs Lall': 'I shall watch the Regatta through opera glasses. It is very like the opera. It is long, and people shout.',
    'Joyce': 'I’ll come down with a flask on Saturday. I’m not one for racing. I like it when they’ve all stopped.',
    'Pat': 'I’ve a parcel for Saturday that says “BOAT” on it. I’m not saying whose it is. It’s dripping.',
    'Marta': 'Wren’s boat has lived in our bath since Monday. I’ve been washing round it.',
  },
  during: {
    'Mags': ['Look at the water! Then look at your boat! Then look at the water AGAIN! That’s all I ever DO!', 'I’ve had this whistle in since breakfast! I had breakfast ROUND it!'],
    'Olwen': 'Testing! One, two! That wasn’t the megaphone! That’s just ME! You wait till I find the button!',
    'Dov': 'Mine’s the yellow one. Make me an offer. It goes up if I win. It goes up if I lose, as well.',
    'Wren': 'My digger’s the captain! He can’t swim! But he can DIG, so he’ll be fine when he gets to the bottom!',
    'Noor': 'Would all boats please keep to the left. I don’t expect it. I’d only like it to have been said.',
    'Fitz': 'She sits low in the water. That is dignity. I believe she may also be letting some of it in.',
    'Len': 'Mine’ll stop at the buoys. Don’t shout at it. It’s got a timetable.',
    'Kit': 'I’m not allowed to say who I want to be last. It’s me. I’m not even in it. I just want the chips.',
    'Mrs Lall': 'I have a small bet with myself. I am already a pound up.',
    'Joyce': 'I picked one to cheer for, and then I felt bad about the others. So I’m cheering for the water.',
    'Pat': 'I’m holding the coats. You learn a lot from a coat. I’m saying nothing.',
    'Marta': 'If that digger goes in, it’s me that goes in after it. I’ve got my swimming costume on under this.',
  },
  after: {
    'Mags': ['Nobody sank! Somebody ALWAYS sinks! I’m nearly disappointed!', 'Best Regatta since the last one! And that one was the best since the one BEFORE!'],
    'Olwen': 'I’ve lost my voice! Don’t you worry! I’ve got ANOTHER one!',
    'Dov': 'Sold her. Two quid and a shell, to Wren. There’ll be a digger on it by tea time.',
    'Wren': 'My digger fell off, and he FLOATED! He never even knew! He’s so PROUD!',
    'Noor': 'All six boats have been accounted for. One of them has gone soft. It was the one made of paper.',
    'Fitz': 'She was magnificent. I shall give her a proper send-off. I was thinking of butter.',
    'Len': 'Stopped at every stop. Nobody got on. But they could have.',
    'Kit': 'I’ve done forty bags today. I ate one. I’m calling it thirty-nine.',
    'Mrs Lall': 'I stood on a chair. I should be glad if that went no further than the harbour.',
    'Joyce': 'They’ve all stopped now. Look. This is my favourite bit. It’s the water putting itself straight.',
    'Pat': 'I shouted. Me. A whole word. I don’t even know who it was for.',
    'Marta': 'I went in, in the end. Nobody’d fallen in. I just fancied it.',
  },
  nextDay: {
    Mags: 'Quiet today! I blew the whistle, just to see! ELEVEN people came running!',
    Marta: 'Wren took the boat to bed. I found it this morning, moored to a foot.',
    Fitz: 'I had her with butter, and a little pepper. She was always a giving vessel.',
    Noor: 'My boat has dried out on the office radiator. It is a form again. I’ve had to approve it.',
    Joyce: 'There’s a very small boat in with the bees. Nobody’s owned up. They’ve started on the sail.',
  },
  missed: {
    Mags: 'You missed the Regatta! Doesn’t matter! I’ll do it for you! SPLASH! There! That was most of it!',
    Kit: 'You missed the Regatta. Somebody was last, and they got chips. So it was basically a perfect day.',
    Wren: 'We did the Regatta and you weren’t there! I saved you some of the WATER! It’s in this shoe!',
    Pat: 'You weren’t at the Regatta. I held your coat anyway. I held a coat, and I thought of you.',
    Dov: 'Shame about Saturday. I’d have sold you a boat. I’d have sold you two, and some string.',
  },
  prints: {
    'hull-wide': { carry: 'the wide hull', about: 'A wide one, for the Regatta on Saturday. It sits on the water like a cat on a wall. Good in chop.' },
    'hull-long': { carry: 'the long hull', about: 'A long one, for the Regatta on Saturday. It’s quick on flat water, and doesn’t care for bumps.' },
    'hull-twin': { carry: 'the double hull', about: 'Two side by side, for the Regatta on Saturday. They step over rollers, like somebody in good boots.' },
  },
  first: chipsFor,
  also: regattaLines,
}
