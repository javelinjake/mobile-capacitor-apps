import type { TreeId } from '../../games/waking-the-trees'

/** What is said over the trees themselves: whose each one is and how it wakes, what Fitz says as you go, and what a noise that size does. */

export interface TreeWords {
  /** What it is called, as in “Fitz’s Slack-ma-Girdle”. They are all real, and nobody here chose them. */
  name: string
  /** Whoever’s it is, before you start. */
  brings: string
  /** What you see when it wakes up. */
  wakes: string
  /** Whoever’s it is, when it is left to have a lie-in. */
  liesIn: string
}

export const treeWords: Record<TreeId, TreeWords> = {
  'slack-ma-girdle': {
    name: 'Fitz’s Slack-ma-Girdle',
    brings: 'She’s a Slack-ma-Girdle. That’s the real name. I’d nothing to do with it, and neither had she.',
    wakes: 'It wakes up all at once, and drops one leaf that it’s been keeping since October.',
    liesIn: 'Ah, leave her be. She was up till all hours in the autumn, being picked.',
  },
  'peasgoods-nonsuch': {
    name: 'Pat’s Peasgood’s Nonsuch',
    brings: 'It’s a Peasgood’s Nonsuch. It came by post. I carried it. I’ve hardly mentioned it to anybody.',
    wakes: 'It wakes with a start, and looks round for whoever’s been talking. It’s Pat. It’s been Pat all along.',
    liesIn: 'Well, I shan’t say a word to anybody. It’s had a late night. You can tell by the twigs.',
  },
  'catshead': {
    name: 'Len’s Catshead',
    brings: 'Catshead, that is. Cooking apple. Comes when you call it about as often as the other sort.',
    wakes: 'It opens one eye, and then the other, and then it stretches. It really is quite a lot like a cat.',
    liesIn: 'That’s a Catshead for you. Heard every word. Chose not to.',
  },
  'pigs-snout': {
    name: 'Wren’s Pig’s Snout',
    brings: 'It’s called a Pig’s Snout. That’s its REAL name. I got to choose off a list. Who’d choose anything else?',
    wakes: 'It gives a sort of grunt. Wren looks at everybody, one at a time, to make sure that they heard.',
    liesIn: 'Is it pretending? I pretend. You have to breathe slowly. It’s REALLY good at it.',
  },
  'ten-commandments': {
    name: 'Mrs Lall’s Ten Commandments',
    brings: 'It is a Ten Commandments. It keeps nine of them. I shall not say which one it has trouble with.',
    wakes: 'It stands up very straight, as if it had been awake the whole time and was only thinking.',
    liesIn: 'One does not wake a guest twice. It will come down when it is ready. I shall keep something warm.',
  },
  'hoary-morning': {
    name: 'Marta’s Hoary Morning',
    brings: 'It’s a Hoary Morning. I saw the label and I thought, that’s me. That’s me at about ten to seven.',
    wakes: 'It wakes up slowly, from the bottom, like somebody who’s heard small feet on the stairs.',
    liesIn: 'Oh, let it sleep. Somebody ought to. I’ll stand here and look at it, if that’s all right.',
  },
  'sops-in-wine': {
    name: 'Sunita’s Sops in Wine',
    brings: 'It’s a Sops in Wine, love. I thought it was a pudding. I’d paid for it by the time I found out.',
    wakes: 'It wakes up warm. You can feel it from here. All the snow round the tub’s gone soft.',
    liesIn: 'Bless it. I’ll do it a toastie for when it’s up. I know, love. But I’d feel better.',
  },
  'knobby-russet': {
    name: 'Dev’s Knobby Russet',
    brings: 'It’s a Knobby Russet. I was asleep when I ordered it. I woke up, and I had a tree.',
    wakes: 'It yawns, and then Dev yawns, and then it goes right round everybody and back to the tree.',
    liesIn: 'That’s what I look like, from the outside? It’s quite nice, isn’t it? It’s sort of peaceful.',
  },
  'bramley': {
    name: 'Joyce’s old Bramley',
    brings: 'And the old Bramley. She’s a hundred and four, and she’s deaf on the shed side. So she has eight.',
    wakes: 'She takes her time. Every branch creaks, one after another, all the way up. Then she opens her eyes.',
    liesIn: 'She’s a hundred and four. If she’d like another ten minutes, she can have them.',
  },
}

/** What Fitz says, with the pan. */
export const fitzWords = {
  yours: 'That’s it. Now you knock it back to them, or tell me which you heard.',
  again: 'Not quite that one. Here, I’ll give it to you slower. Listen for the waits.',
  unsure: 'That was a grand noise, but I couldn’t tell you which it was. Have another go. Nobody’s counting.',
  everybody: 'And now everybody, all at once, as loud as you like. It’s for luck. It’s mostly for the shouting.',
}

/** What Bea says, when she has come with the drum. */
export const beaWords = 'I’ll do the big one at the start of each bit. So when I go BOM, that’s a new bit.'

/** What happens each time everybody makes a noise at once. There are more of them than anybody hears in a year. */
export const NOISES = [
  'A window goes up in the high street. “Is it the trees?” “It’s the trees.” The window goes down again.',
  'An owl gets up, has a look at everybody, and goes to live somewhere else.',
  'All the snow comes off the tree at once. It’s been waiting for somebody to stand there. It’s Fitz.',
  'Len hits the dustbin lid. He’s only allowed the one go. He looks about ten years younger.',
  'Mrs Lall rings her dinner bell, once. In the next village, two people sit down.',
  'Down at the station a whistle blows. There isn’t a train. It didn’t want to be left out.',
  'The bees hum one note, all of them together, and go back to sleep.',
  'The robin sings the whole of it back, only faster, and puts a twiddle on the end.',
  'A long way out, a boat sounds its horn. Everybody waves, in the dark, in case.',
]

/** After the last of them. */
export const QUIET = 'And then everybody stops. You can hear the snow. You can hear three trees not being asleep.'
