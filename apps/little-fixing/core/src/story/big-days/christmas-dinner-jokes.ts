import type { Ending, JokeId, NoveltyId } from '../../games/christmas-dinner/rules'

/** The ten jokes, all of them bad, and what is in with them. */

export interface Joke {
  asks: string
  /** The three ways it might finish. The first of them is the one on the bit of paper. */
  ends: Record<Ending, string>
  /** What whoever pulled it with you has to say about each. */
  says: Record<Ending, string>
}

export const jokes: Record<JokeId, Joke> = {
  'stamp': {
    asks: 'What did the stamp say to the envelope?',
    ends: { groan: '“Stick with me. We’ll go places.”', sense: 'Nothing. It’s a stamp.', odd: '“Hello. I’m Derek.”' },
    says: {
      groan: 'Ohhh. I’ve been licking those for thirty years, and not one of them’s ever said that to me.',
      sense: 'That’s right. They don’t. I’m with them all day, and I’d have noticed.',
      odd: 'There’s a Derek on my round. I’ll tell him. He’ll not know what to say.',
    },
  },
  'tram': {
    asks: 'What did the tram say when it took a wrong turn?',
    ends: { groan: '“Sorry. I’ve lost track.”', sense: 'It can’t. It’s on rails.', odd: '“Ding.”' },
    says: {
      groan: 'All those years I drove her, and I was waiting for that. I could have waited a bit longer.',
      sense: 'Correct, that is. You could drive one, with an answer like that.',
      odd: 'She does say that. She says it very well. That’s not a joke, though. That’s the bell.',
    },
  },
  'printer': {
    asks: 'What does a printer do when it gets cold?',
    ends: { groan: 'It puts on another layer.', sense: 'It curls up at the corners.', odd: 'It asks the toaster.' },
    says: {
      groan: 'No. NO. I’m going to think of that at four in the morning. I’m going to be on my own with it.',
      sense: 'It does do that, though. That’s not a joke. That’s just February.',
      odd: 'I’ve seen how a toaster looks at a printer. It’d want something in return.',
    },
  },
  'music-box': {
    asks: 'Why was the music box in such a state?',
    ends: { groan: 'Somebody had wound it up.', sense: 'It had a tooth missing.', odd: 'It had seen the violin’s bill.' },
    says: {
      groan: 'I see. I shall need a moment. I should like it written down that I did not laugh. I made a noise.',
      sense: 'That is perfectly possible, and rather sad. One would take it to be mended.',
      odd: 'I have met that violin. We do not discuss it at table.',
    },
  },
  'fish': {
    asks: 'What do you call a fish with no I’s?',
    ends: { groan: 'A fsh.', sense: 'You’d still call it a fish.', odd: 'You can’t. It hasn’t got a phone.' },
    says: {
      groan: 'FSH! It’s FSH! That’s how I SPELL it! I’ve been right ALL ALONG!',
      sense: 'That’s not a joke. That’s just being nice to a fish.',
      odd: 'It’d only need a really small phone! It could keep it behind its fin!',
    },
  },
  'marrow': {
    asks: 'Why did the marrow go red?',
    ends: { groan: 'It saw the salad dressing.', sense: 'It was a pumpkin.', odd: 'It had told a fib.' },
    says: {
      groan: 'Cover her ears! She’s only a marrow! She’s led a very sheltered life!',
      sense: 'A pumpkin. Quite right. I’ve seen it happen, at shows. One says nothing.',
      odd: 'She has never told a fib in her life. It was I who said twelve pounds.',
    },
  },
  'bees': {
    asks: 'How do bees do their hair?',
    ends: { groan: 'With a honeycomb.', sense: 'With their front legs.', odd: 'They have a man in.' },
    says: {
      groan: 'Oh, dear. I shan’t tell them. They work so hard. They’d only stop and think about it.',
      sense: 'They do, dear! The front ones, and ever so quick! You’ve been watching them. I’m touched.',
      odd: 'They did have a man in, dear, about the roof. He left quite quickly.',
    },
  },
  'lobster': {
    asks: 'Why wouldn’t the lobster share his pudding?',
    ends: { groan: 'He was shellfish.', sense: 'It had brandy in it.', odd: 'The tide was coming in.' },
    says: {
      groan: 'SHELLFISH! They heard THAT in PORTUGAL! They’ve sent it BACK!',
      sense: 'BRANDY! Then I don’t BLAME him! I’d be under the TABLE with it!',
      odd: 'You eat UP, when the tide’s coming! That’s not a JOKE! That’s ADVICE!',
    },
  },
  'train': {
    asks: 'What do you call a train with a cold?',
    ends: { groan: 'An achoo-choo.', sense: 'Late.', odd: 'Gerald.' },
    says: {
      groan: 'I shall hear that every time I pick up the microphone. “The train now sneezing.” There. It’s begun.',
      sense: 'Late. Yes. That is what one calls it. There’s a form.',
      odd: 'There was a Gerald. He was a very small shunter. He never had a day’s illness in his life.',
    },
  },
  'breakfast': {
    asks: 'What does a lighthouse keeper have for breakfast?',
    ends: { groan: 'Beacon and eggs.', sense: 'Toast, at teatime.', odd: 'The moon, if it’s up.' },
    says: {
      groan: 'I went and lived on a hill to get away from that one. And here it is. It’s got a hat on.',
      sense: 'Toast, at teatime. That’s exactly right. I knew one. He had jam on Sundays.',
      odd: 'I knew one who tried. It’s a good deal further up than you’d think.',
    },
  },
}

/** In the middle of a sentence. */
export const novelties: Record<NoveltyId, string> = {
  comb: 'a comb, for a mouse',
  frog: 'a frog that nearly jumps',
  tape: 'a tape measure that gives up at six',
  spanner: 'a spanner for something very small',
  moustache: 'a moustache, with no instructions',
  die: 'a die with two threes on it',
  glass: 'a magnifying glass that makes things smaller',
  ring: 'a ring, for a queen with thin fingers',
  whistle: 'a whistle that only the cat can hear',
  puzzle: 'a jigsaw with one piece',
}
