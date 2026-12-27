import type { BigDayEnd } from './types'
import { tell, voice } from '../say'

const sunita = voice('Sunita')
const lall = voice('Mrs Lall')

/** How Christmas dinner went, which is to say, how loud the groans were. */
export const ends: Record<string, BigDayEnd> = {
  roof: {
    inShort: 'Five crackers, and five groans. They heard it at the harbour.',
    says: [
      tell('That’s five out of five. The last groan sets the cups swinging on their hooks, and wakes up Dev.'),
      sunita('That’s the worst Christmas dinner we’ve ever had, love. It was awful. Can you come again next year?'),
    ],
    after: {
      'Sunita': ['The cups are still going. Listen. That’s you, that is. That’s five jokes’ worth.', 'I’ve run this place eleven years, and I’ve never had a groan like it. I had one go right through the till.'],
      'Bex': 'You knew all of them. You KNEW them. How long have you been carrying that around, love?',
      'Mrs Lall': 'Five. In a row. I have sat through whole operas that were kinder.',
      'Kit': 'That was basically perfect. You’re not even laughing. That’s what makes it so bad.',
      'Mags': 'FIVE of them! I’ve been in STORMS that made less NOISE!',
    },
    nextDay: {
      Sunita: 'I found a hat in the soup this morning. I left it a minute. It looked so comfortable.',
      Len: 'I told “lost track” to the tram, first thing. She’s not started since.',
      Pat: 'I’ve told all five on my round. Nobody’s answered the door to me since number nine.',
    },
    lastYear: {
      'Sunita': 'I’ve screwed the cups down, love. After last year. I’m not saying don’t. I’m saying I’m ready.',
      'Mrs Lall': 'You will be beside me again this year, I understand. I have brought cotton wool.',
      'Kit': 'Have you got any new ones? Say no. Say yes. No, don’t tell me.',
    },
  },
  groans: {
    inShort: 'There was a good deal of groaning, and second helpings.',
    says: [
      tell('That was a very respectable lot of groaning. Somebody has put their head down on the sprouts.'),
      sunita('Lovely, love. Terrible. You want one or two that don’t work, or people can’t get their breath.'),
    ],
    after: {
      Sunita: ['I’ve had louder, and I’ve had quieter, and I’ve never had so many people ask for the recipe for a joke.', 'You got most of them. The rest, I liked yours better. Yours had a story in it.'],
      Bex: 'I nearly had gravy down my nose, love. Twice. That’s how you know it’s Christmas.',
      Fitz: 'I laughed at one of them. I shan’t say which. The marrow is not speaking to me.',
      Arthur: 'There were some delays to the groaning, but most of it ran as advertised.',
    },
    nextDay: {
      Sunita: 'It’s all cold cuts today, love. And I’ve still got two of those jokes going round and round.',
      Bex: 'I’ve woken up with a hat on. I’ve got no memory of going to bed in it. I’m leaving it.',
    },
    lastYear: {
      Sunita: 'You nearly had the cups off the wall last year. I’ve moved the good ones, love. Go on. Do your worst.',
      Pat: 'I’ve been telling last year’s all year. I could do with some new bad ones.',
    },
  },
  sense: {
    inShort: 'You answered the jokes so sensibly that Mrs Lall took notes.',
    says: [
      tell('Hardly anybody groaned. You just answered them, one after the other. It’s been extremely interesting.'),
      lall('That was most informative. I had no idea. I have made a note of the one about the pudding.'),
      sunita('I’ve never known crackers do that, love. I feel like I’ve been to a museum. With sprouts.'),
    ],
    after: {
      'Sunita': ['Nobody’s ever answered them before, love. We’ve always just let them hang there.', 'I went and looked one of them up. You were right. I don’t know what I’m going to do with that.'],
      'Mrs Lall': 'A joke is a question that nobody has had the manners to answer. You had the manners.',
      'Noor': 'At last. Somebody’s dealt with them. I’ve been wanting those closed off for years.',
      'Dev': 'I learned three things at Christmas dinner. That’s never happened. I had to go and stand by the window.',
      'Kit': 'You broke the crackers. You literally out-thought a cracker. I’m going to tell people about this.',
    },
    nextDay: {
      Sunita: 'I keep starting to groan, and then thinking, no, that’s a fair point.',
      Noor: 'I’ve filed your answers. If anybody finds a lobster behaving oddly with a pudding, we’re covered.',
    },
    lastYear: {
      'Sunita': 'Last year you answered them all, love. I had a man in from the library. He only wanted to shake your hand.',
      'Mrs Lall': 'I have brought a pencil. I found last year’s jokes extremely useful.',
    },
  },
  left: {
    inShort: 'You slipped off early, and they kept your crackers for tea time.',
    says: [tell('Behind you there’s a bang, and then a silence, and then about nineteen people going “ohhh”.')],
    after: {
      Sunita: 'We did the rest at tea time, love. Fitz did your half. He was very moved. He’s kept the hat.',
      Fitz: 'I had the honour of pulling your crackers for you. I won a comb. I’ve no use for it, and I’m delighted.',
    },
    nextDay: {
      Sunita: 'There’s a plate in the fridge with your name on. There’s a hat on it as well, so it doesn’t feel left out.',
    },
    lastYear: {
      Sunita: 'You had to dash off, last year. Stay for the pudding this time, love. It’s on fire. It’s the best bit.',
    },
  },
}
