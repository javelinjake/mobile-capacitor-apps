import type { Lines, PersonId } from './types'

/** Everything the twelve of them say. This is most of the charm of the game, so read it out loud before changing it. */
export const LINES_OF: Record<PersonId, Lines> = {
  osei: {
    first: [
      'That’s in nice condition.',
      'You’ve looked after this.',
      'Good morning. Is this one spoken for?',
      'My wife would like that. So would I.',
      'Let’s not take all day over it.',
    ],
    more: ['Shall we say {offer}?', '{offer} is fair to both of us.'],
    cross: ['Now, now. {offer}.', 'I taught maths for 30 years. {offer}.'],
    yes: ['A fair price. Thank you.', 'Done. I’ll carry it myself.'],
    gone: 'Another day, perhaps.',
  },
  pat: {
    first: [
      'Seen better in a skip.',
      'What’s that meant to be?',
      'I’m only in here because it’s raining.',
      'You want money for that?',
      'It’s got a smell.',
    ],
    more: ['I could do {offer}.', '{offer}. That’s me being nice.'],
    cross: ['You’re having a laugh. {offer}.', 'Did you bang your head? {offer}.'],
    yes: ['Go on, then.', 'Fine. It’ll do for the dog.'],
    gone: 'Keep it. It suits you.',
  },
  jas: {
    first: [
      'Aw, I love it! What’s your best price?',
      'Oh my days, look at that!',
      'I’ve wanted one of these since yesterday.',
      'It’s so nice I could cry.',
      'Don’t sell it! Unless it’s to me.',
    ],
    more: ['I’ve found a bit more! {offer}?', '{offer}, and I’ll walk home.'],
    cross: ['That’s my rent! {offer}?', 'I can’t. I just can’t. {offer}?'],
    yes: ['Yes! Best day ever!', 'I’m calling it Kevin.'],
    gone: 'I’ll just come and visit it.',
  },
  keith: {
    first: [
      'There’s a chip in that.',
      'I’ve done some research.',
      'What would you say is wrong with it?',
      'I’ve got all day, you know.',
      'They don’t make them like that. Thankfully.',
    ],
    more: ['I could stretch to {offer}.', '{offer}. I’m writing this down.'],
    cross: ['I’ve seen it for less in Kettering. {offer}.', 'I’ll be writing to someone. {offer}.'],
    yes: ['I’ll need a receipt.', 'Right. That was quicker than I’d hoped.'],
    gone: 'People will hear about this.',
  },
  vera: {
    first: [
      'My mother had one of these.',
      'Oh. I haven’t seen one since the old house.',
      'Would you let me hold it?',
      'We had the pair, once.',
      'I broke one just like it in 1961.',
    ],
    more: ['Could you let it go for {offer}, love?', 'I’ve got {offer} in my purse.'],
    cross: ['Oh, that is a lot, love. {offer}?', 'Mother would have a fit. {offer}?'],
    yes: ['Thank you, love. It’s coming home.', 'I’ll put it by the window.'],
    gone: 'Never mind, love. Never mind.',
  },
  lol: {
    first: [
      'I’ve got three like it in the van.',
      'Can’t shift these, mate. I’m doing you a favour.',
      'Trade price, yeah? We’re both trade.',
      'What’s the least you’d take? Go lower.',
      'Lovely, that. I mean, awful.',
    ],
    more: ['{offer}. I’m cutting my own throat here.', 'Call it {offer} and you never saw me.'],
    cross: ['Do I look like a tourist? {offer}.', 'Behave. {offer}.'],
    yes: ['Pleasure. Don’t look in my window tomorrow.', 'Sold. Quick, before I grin.'],
    gone: 'Your loss, pal.',
  },
  gus: {
    first: [
      'Is it, um, is it for sale?',
      'Sorry. Hello. Sorry.',
      'I’m just looking. At that one. For an hour.',
      'It’s a present. For, um. For me.',
      'You’re probably busy. Are you busy?',
    ],
    more: ['I could, um, do {offer}?', 'Is {offer} rude? Sorry.'],
    cross: ['Oh. Gosh. Um. {offer}?', 'I’ve gone all hot. {offer}?'],
    yes: ['Really? Thank you. Sorry. Thank you.', 'I’m going to run now.'],
    gone: 'Sorry to have bothered you.',
  },
  dee: {
    first: [
      'Tenner. Cash. Now.',
      'I’m on a meter.',
      'That one. How much? Go.',
      'You’ve got two minutes. One’s gone.',
      'Don’t wrap it.',
    ],
    more: ['{offer}. Quick.', '{offer}. The meter’s running.'],
    cross: ['No. {offer}. Last chance.', 'I’ve got a train. {offer}.'],
    yes: ['Done. Bye.', 'Good. Next.'],
    gone: 'No. Bye.',
  },
  lund: {
    first: [
      'Hm. Is it? It might be. Hm.',
      'Hm. Where did you get this? Hm.',
      'Hm. I had it down as older.',
      'Somebody’s glued this. Hm.',
      'I’m not here. I’m at a conference.',
    ],
    more: ['I could go to {offer}, for the department.', '{offer}. They’ll never read the receipt.'],
    cross: ['I’ve a grant, not a fortune. {offer}.', 'My dear friend, no. {offer}.'],
    yes: ['Splendid. Nobody tell the museum.', 'Mine. I mean, thank you.'],
    gone: 'I shall have to write a paper instead.',
  },
  twins: {
    first: [
      'We’ve got pocket money.',
      'It’s for Mum. Don’t tell Mum.',
      'I saw it first. No, I did.',
      'Is it haunted? We want it haunted.',
      'We’ll share it. We won’t, but we’ll say we will.',
    ],
    more: ['We’ve got {offer} and a button.', 'We counted again. {offer}.'],
    cross: ['That’s ALL the sweets! {offer}!', 'We’re only nine! {offer}!'],
    yes: ['Deal! Shake! Now shake mine!', 'We’re rich! No. We were.'],
    gone: 'We’re telling.',
  },
  mo: {
    first: [
      'I’ll be honest, it’s exactly what I’m after.',
      'I shouldn’t say this, but I dreamt about it.',
      'I’m terrible at this. I just want it.',
      'I’ve told everyone I’m getting that today.',
      'I’d hide how much I like it, but look at my face.',
    ],
    more: ['Honestly? I can do {offer}.', 'I said I’d stop ages ago. {offer}.'],
    cross: ['I’ll be honest, that hurt. {offer}.', 'I can’t lie, I haven’t got it. {offer}.'],
    yes: ['Yes. Obviously yes.', 'I’m so happy. I’m no good at hiding it.'],
    gone: 'I’ll be honest, I’m upset.',
  },
  blythe: {
    first: [
      'How quaint.',
      'One has a space in the east wing.',
      'Does it come with the little table?',
      'Somebody usually does this for me.',
      'Is this where people buy things?',
    ],
    more: ['Would {offer} do?', 'I’m told {offer} is a lot.'],
    cross: ['I beg your pardon? {offer}.', 'Does that include the building? {offer}.'],
    yes: ['Charming. Have it sent.', 'Lovely. Somebody pay the person.'],
    gone: 'Hugo, bring the car.',
  },
}

/**
 * Professor Lund hums twice when a thing is worth more to him than usual, and it is true, because it is what the
 * notebook says about him. These are the places in his `first` where he does.
 */
export const HUMS_TWICE: readonly number[] = [0, 1]
